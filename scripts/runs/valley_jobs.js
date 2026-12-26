// npm run play -- "?valley&quality=low&blind" run=scripts/runs/valley_jobs.js   The valley's deliveries, each driven from its ring to its door on the real page by the test bench's own drivers (src/bench/driver.ts) in the car as it was found, and the marks to set by it.
// Run it again when a street of the stretch has got something new standing in it, or the car drives otherwise: it says what each driver came to beside the marks as they are, and what the marks would be by the bench's rule. The marks are one table, MARKS in src/valley/jobsList.ts.
// More switches: &job=ice for one job; &by=steady for one driver (careful, steady, quick, gentle, easy, level, slides, taps, crude, passer, wrecker); &stage=3 puts every part on the car at that stage; &record says what stands along the two sideways ways and does nothing else (`npm run bench -- streets record`); &only=none leaves the valley bare, to know what the things in the streets cost; &check does only the checks (begun, given up, begun again, the map and the list one at a time, carried off by the map, put back on the road, rescued from the river, late for the bell, a slide that does not count, a result kept before its paper, rubbish in what is kept).
// What the drivers are: `careful` never goes over 60 (the third mark against the clock is his), `steady` is an ordinary good drive and has no nitro, `quick` cuts the bends and uses it. The bowls are driven by one who takes the arches at 45 km/h, one at 80 and one who does not mind them, the carp by the three ordinary ones, whatever is sideways by one who slides at every corner as a person does (`taps` is the same one with keys; `crude` comes to every corner at fifty with the wheel full over, and is the one who swings from side to side on the sand). In the market and in the harbour somebody drives at whatever can break.
const asks = new URLSearchParams(location.search);
const { driverFor, skillNamed } = await import('/src/bench/driver.ts');
const { allAt, fittedOf, plain } = await import('/src/bench/rig.ts');
const { FINGERS, streetSlider, THUMB } = await import('/src/bench/streetSlider.ts');
const { Turbo } = await import('/src/garage/turbo.ts');
const { VALLEY_JOBS, valleyJob } = await import('/src/valley/jobsList.ts');
const { drive, land, jobs, obstacles } = g;
const DT = 1 / 60;
const build = { ...plain(), stages: allAt(Number(asks.get('stage') ?? 0)) };
const fitted = fittedOf(build);
const turbo = new Turbo(fitted);
drive.fit(fitted.tune, fitted.nitro);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const places = jobs.state().places;

// ---- The ways: from ring to ring by these corners. A name and a place: along that road as far as there. A name alone: along that road to where the next one named crosses it, or to the door if there is none.
const WAYS = {
  bowls: { 'over the arches': [[0, -140], [0, -700], [0, -724]] },
  eel: { 'over the arches': [[20, -712], [0, -700], [0, -140]] },
  umbrellas: { 'over the arches': [[0, -215], [0, -582], [-108, -580], [-108, -649], [-215, -656], [-215, -712]] },
  market: { 'over the arches': [[0, -580], [0, -345]] },
  ice: {
    'over the arches': [[440, -345], [0, -345], [0, -612], [24, -630]],
    'by the sea': [[440, -345], ['The river road', [870, -242]], ['The valley ring', [862, -640]], [840, -624]],
  },
  letter: { 'past all of them': ['Spear Street', 'Horse Street', 'Bow Street', "Bowyers' Street", 'Saddle Street'] },
  candle: {
    'by the long bend': ['Moss Lane', 'Temple Street', 'Horse Street', 'Saddle Street', "Bowyers' Street"],
    'by the great ring': ['Moss Lane', 'The great ring', "Bowyers' Street"],
  },
  storm: { 'round by Pilot Street': ['Quay Street', 'Net Street', 'Pilot Street', 'Tea Ship Street', 'The great ring', 'Net Street', ['Quay Street', [948, -975]], 'The long bridge', 'Fan Island street'] },
  rake: { 'round the wreck': ['Boat House Lane', 'The valley ring', ['Over the sand', [1090, 1370]], [1010, 1450], [992, 1500], [955, 1492], [962, 1450], [1010, 1430], [1090, 1370], 'Over the sand', 'The valley ring', 'Boat House Lane'] },
  carp: {
    'by the hairpins': ['The shrine touge', 'The cliff shrine road'],
    'through the gates': [['The shrine touge', [-1470, 520]], [-1470, 533], [-1470, 551], ['The gate road', [-1460, 1120]], 'The shrine touge', 'The cliff shrine road'],
  },
  eggs: { 'by the pilgrims’ way': [['Steam Street', [-1090, -1150]], 'The springs ring', "The pilgrims' way", 'The white mountain road'] },
};
function routeOf(job, via) {
  const { from, to } = places[job];
  const points = [[from.x, from.z]];
  const nearest = (road, [x, z]) => road.x.reduce((best, _, i) => (Math.hypot(road.x[i] - x, road.z[i] - z) < Math.hypot(road.x[best] - x, road.z[best] - z) ? i : best), 0);
  const named = (name) => land.roads.find((r) => r.name === name);
  /** Where two roads meet: of all the places, the one nearest to where he is. */
  const meet = (a, b, [x, z]) => {
    let best = null;
    for (let i = 0; i < a.x.length; i++) {
      const j = nearest(b, [a.x[i], a.z[i]]);
      const apart = Math.hypot(b.x[j] - a.x[i], b.z[j] - a.z[i]);
      if (apart > 9) continue;
      const cost = apart * 8 + Math.hypot(a.x[i] - x, a.z[i] - z) * 0.5;
      if (!best || cost < best.cost) best = { cost, at: [b.x[j], b.z[j]] };
    }
    if (!best) throw new Error(`${job}: ${a.name} does not meet ${b.name}`);
    return best.at;
  };
  via.forEach((v, k) => {
    if (typeof v[0] === 'number') return points.push(v);
    const road = named(typeof v === 'string' ? v : v[0]);
    if (!road) throw new Error(`${job}: no road is called ${v}`);
    const next = via[k + 1];
    const goal = typeof v !== 'string' ? v[1] : !next ? [to.x, to.z] : typeof next[0] === 'number' ? next : meet(road, named(typeof next === 'string' ? next : next[0]), points.at(-1));
    const [a, b] = [nearest(road, points.at(-1)), nearest(road, goal)];
    // (Round a ring it is the shorter way.)
    const n = road.x.length - 1;
    const back = road.round && Math.abs(b - a) > n / 2;
    for (let i = a; i !== b; i = back ? (i - Math.sign(b - a) + n + 1) % (n + 1) : i + Math.sign(b - a)) points.push([road.x[i], road.z[i]]);
  });
  points.push([to.x, to.z]);
  const line = [];
  let [left, length] = [0, 0];
  for (let i = 0; i + 1 < points.length; i++) {
    const [[ax, az], [bx, bz]] = [points[i], points[i + 1]];
    const long = Math.hypot(bx - ax, bz - az);
    length += long;
    let t = left;
    for (; t < long; t += 2) line.push({ x: ax + ((bx - ax) * t) / long, z: az + ((bz - az) * t) / long });
    left = t - long;
  }
  line.push({ x: to.x, z: to.z });
  const OPEN=[[68,3.45,2.55],[-34,-3.45,2.5],[-107,3.45,2.5],[-182,-3.45,2.5],[-262,3.5,2.6],[-310,0,4.6],[-450,0,6],[-492,4,2.6],[-598.5,-4.5,2.8],[-643,-3.6,2.5],[-688,3.6,2.5]];
  const P=[[100,0,4.6],...OPEN,[-712,0,6]];
  for(const p of line){ if(Math.abs(p.x)>1.5||p.z<-720) continue; for(let i=0;i+1<P.length;i++) if(p.z<=P[i][0]&&p.z>=P[i+1][0]){const [A,B]=[P[i],P[i+1]];const t=Math.min(1,Math.max(0,(A[0]-7-p.z)/(A[0]-B[0]-14)));p.x=A[1]+(B[1]-A[1])*t*t*(3-2*t);for(const Q of [A,B])if(Math.abs(p.z-Q[0])<9)p.lim=Q[2];}}
  // (A street ten metres wide or more may have things standing 1.2 m in from its edge: src/valley/dressing.ts.)
  const wide = line.map((p) => {
    const at = land.roadAt(p.x, p.z);
    return at ? Math.max(3.2, at.road.width / 2 - (at.road.width >= 10 ? 1.2 : 0) - Math.max(0, at.far - 2)) : 4;
  });
  line.forEach((p, i) => Object.assign(p, { y: 0, half: Math.min(p.lim??9, ...wide.slice(Math.max(0, i - 7), i + 8)) }));
  return { name: job, title: job, line, length, enters: 0, stops: true, job: null, posts: [], blocks: [], roads: [], square: null };
}

// ---- Hands on the page's own car, in the page's own frame.
let hands = null;
const step = drive.step.bind(drive);
drive.step = (asked, dt) => (turbo.step((hands ?? asked).throttle, drive.tune, dt), step(hands ?? asked, dt));
const REST = { steer: 0, throttle: 0, brake: 0, handbrake: 0, nitro: false, reset: false };
const frames = (n) => {
  for (let i = 0; i < n; i++) g.step(DT, false);
};
const until = (so, seconds) => {
  for (let t = 0; t < seconds; t += DT) {
    if (so()) return true;
    g.step(DT, false);
  }
  return so();
};

/** Who drives by looking ahead, no more: for the two who leave the way on purpose, and have to find it again. */
function followerFor(route, bend, straight, before = 4) {
  const { line } = route;
  const last = line.at(-1);
  const way = (i) => Math.atan2(-(line[Math.min(line.length - 1, i + 4)].x - line[i].x), -(line[Math.min(line.length - 1, i + 4)].z - line[i].z));
  const self = { at: 0, way, home: 0, to: (x, z, pace) => {
    const angle = wrap(Math.atan2(-(x - drive.x), -(z - drive.z)) - drive.heading - drive.slip * 0.6);
    const over = drive.speed - (Math.abs(angle) > 1 ? Math.min(pace, 7) : pace);
    return { ...REST, steer: Math.max(-1, Math.min(1, -angle * 2.2)), throttle: self.home < 2 ? 0 : over < 0 ? 1 : 0, brake: self.home < 2 ? 1 : over > 1 ? Math.min(1, over / 4) : 0 };
  } };
  self.go = () => {
    let best = Infinity;
    for (let i = self.at; i < Math.min(line.length, self.at + 40); i++) {
      const far = Math.hypot(line[i].x - drive.x, line[i].z - drive.z);
      if (far < best) (best = far), (self.at = i);
    }
    const { at } = self;
    self.home = Math.hypot(last.x - drive.x, last.z - drive.z);
    // (As fast as he can still brake for the next bend, and for the ring.)
    let pace = Math.min(straight, Math.sqrt(2 * 6 * Math.max(0, (line.length - 1 - at) * 2 - 1)) + 1);
    for (let i = at; i < Math.min(line.length - 9, at + 50); i++) if (Math.abs(wrap(way(i + 4) - way(i))) > 0.5) (pace = Math.min(pace, Math.sqrt(bend * bend + 2 * 6 * Math.max(0, (i + 2 - at) * 2 - before)))), (i = line.length);
    const ahead = line[Math.min(line.length - 1, at + 3 + Math.round(Math.max(0, drive.speed) / 4))];
    return self.to(ahead.x, ahead.z, pace);
  };
  return self;
}
/** One who slides: at each corner he pulls the handbrake with the wheel over, holds it through, and gathers it up. There are six of them; and on the avenue, which is wide enough, he swings her once from the one side to the other. */
function sliderFor(route) {
  const { line } = route;
  const follow = followerFor(route, 14, 24, 16);
  const { way } = follow;
  const corners = [];
  for (let i = 8; i < line.length - 12; i++) {
    const turn = wrap(way(i + 4) - way(i - 8));
    if (Math.abs(turn) > 1 && (!corners.length || i - corners.at(-1).i > 12)) corners.push({ i: i + 2, turn, way: way(i + 6) });
  }
  // (On the sand there is nothing to turn at: he swings her from side to side as he goes.)
  if (route.name === 'rake') {
    corners.length = 0;
    for (let i = 20; i < line.length - 30; i += 1) if (land.cover('sand', line[i].x, line[i].z) > 0.6 && (!corners.length || i - corners.at(-1).i > 32)) corners.push({ i, turn: -1, way: way(i + 6), swing: true });
  }
  const swing = route.name === 'umbrellas' ? line.findIndex((p) => p.z < -532) : -1;
  if (swing > 0) corners.push({ i: swing, turn: -1, way: way(swing), swing: true });
  corners.sort((a, b) => a.i - b.i);
  let now = null;
  return () => {
    let asked = follow.go();
    while (corners[0] && corners[0].i < follow.at) corners.shift();
    const next = corners[0];
    if (next?.swing && next.i - follow.at < 20) {
      const ahead = line[follow.at + 8];
      asked = route.name === 'rake' ? follow.to(ahead.x, ahead.z, 17) : follow.to(ahead.x - 5.5, ahead.z, 21);
    }
    if (!now && next && drive.speed > 9 && (next.i - follow.at) * 2 < (next.swing ? 2 : drive.speed * 0.85 - 3)) now = { ...corners.shift(), t: 0, done: false };
    if (!now) return asked;
    now.t += DT;
    const left = Math.abs(wrap(now.way - drive.heading - drive.slip));
    if (now.swing) {
      if (now.t > 1.1 && Math.abs(drive.slip) < 0.14) now = null;
      return now ? { ...REST, steer: now.t < 0.6 ? 1 : now.t < 1.1 ? -1 : 0, throttle: now.t < 1.1 ? 1 : 0.4, handbrake: now.t < 0.25 || (now.t > 0.6 && now.t < 0.85) ? 1 : 0 } : asked;
    }
    if ((now.t > 0.9 && left < 0.4) || now.t > 2) now.done = true;
    if (!now.done) return { ...REST, steer: -Math.sign(now.turn), throttle: 1, handbrake: now.t < 0.3 ? 1 : 0 };
    if (Math.abs(drive.slip) < 0.1 || now.t > 4) now = null;
    // (A slide goes on until the driver has clearly done with it: he lifts, and she takes hold.)
    return { ...asked, throttle: 0, brake: 0 };
  };
}
/** What stands along a way: posts and walls. */
function thingsOn(route) {
  const [posts, blocks] = [new Set(), new Set()];
  for (let i = 0; i < route.line.length; i += 6) {
    obstacles.gather(route.line[i].x, route.line[i].z);
    for (const post of obstacles.nearPosts) posts.add(post);
    for (const block of obstacles.nearBlocks) blocks.add(block);
  }
  return { posts: [...posts], blocks: [...blocks] };
}
if (asks.has('record')) {
  const { keep } = await import('/src/bench/streets.ts');
  const kept = {};
  for (const job of ['umbrellas', 'letter']) {
    const route = routeOf(job, Object.values(WAYS[job])[0]);
    // (He is taken along it once, so that all of it is made; what he stood in on the way is put back; and at last he stands where he begins.)
    for (let i = 0; i < route.line.length; i += 6) g.place(route.line[i].x, route.line[i].z, 0), frames(3);
    g.part('dress')?.mend?.();
    const things = thingsOn(route);
    jobs.begin(job), frames(1);
    kept[job] = keep(route.line, things, land, drive, places[job].to);
  }
  return JSON.stringify(kept);
}
/** One who drives at things: along the way, at whatever can break within reach ahead, and home. A greedy one takes all he can see, another only what stands near his way. (In the harbour the goods lie close to the walls: there he looks further aside.) */
function wreckerFor(route, sees) {
  const follow = followerFor(route, 9, 19);
  const { counts, bell } = valleyJob(route.name);
  const there = () => drive.x > counts.x[0] && drive.x < counts.x[1] && drive.z > counts.z[0] && drive.z < counts.z[1] - 20;
  let aim = null;
  let tried = 0;
  const left = new Set();
  return () => {
    const asked = follow.go();
    const [fx, fz] = [-Math.sin(drive.heading), -Math.cos(drive.heading)];
    if (aim && ((tried += DT) > 2.5 || !obstacles.nearPosts.includes(aim) || (aim.x - drive.x) * fx + (aim.z - drive.z) * fz < 1)) left.add(aim), (aim = null);
    const way = route.line[follow.at];
    // (What he sees: soft, ahead, and near the way; from the middle of the street each time, so that he hits it slantwise and does not scrape along the walls. He leaves off in time to be home before the bell.)
    if (!aim && there() && Math.hypot(way.x - drive.x, way.z - drive.z) < 2.2 && jobs.state().seconds < bell - 6 - ((route.line.length - follow.at) * 2) / 17)
      for (const post of obstacles.nearPosts) {
        const [dx, dz] = [post.x - drive.x, post.z - drive.z];
        const along = dx * fx + dz * fz;
        if (post.soft && !left.has(post) && along > 6 && along < 26 && Math.abs(dx * fz - dz * fx) < along * sees && (!aim || along < aim.along)) (aim = post), (aim.along = along), (tried = 0);
      }
    return aim ? follow.to(aim.x, aim.z, 14) : asked;
  };
}
/** One who minds the bowls: as the steady one, but no faster than this over the five arches. */
function gentleFor(route, kmh) {
  const drives = driverFor(build, route, skillNamed('steady'));
  return () => {
    const asked = drives(drive);
    const over = drive.z < -318 && drive.z > -450 ? drive.speed - kmh / 3.6 : -1;
    return over > -0.5 ? { ...asked, throttle: over > 0 ? 0 : 0.3, brake: Math.max(0, Math.min(0.6, over / 5)), nitro: false } : asked;
  };
}
/** One who minds the water: he looks at how hard each bend ahead will push it, and is slow enough for it in time. On the straight he is in a hurry. */
function levelFor(route) {
  const { line } = route;
  const follow = followerFor(route, 9, 50);
  const { way } = follow;
  // (How hard he bends and brakes, m/s²: a little less than the water bears.)
  const [BENDS, STOPS] = [5.5, 5];
  const may = line.map((_, i) => Math.sqrt((BENDS * 14) / Math.max(0.02, Math.abs(wrap(way(Math.min(line.length - 5, i + 4)) - way(Math.max(0, i - 3)))))));
  for (let i = line.length - 2; i >= 0; i--) may[i] = Math.min(may[i], Math.sqrt(may[i + 1] ** 2 + 2 * STOPS * 2));
  return () => {
    follow.go();
    const { at } = follow;
    const left = (line.length - 1 - at) * 2;
    const ahead = line[Math.min(line.length - 1, at + 3 + Math.round(Math.max(0, drive.speed) / 4))];
    return follow.to(ahead.x, ahead.z, Math.min(may[Math.min(line.length - 1, at + 2)], Math.sqrt(2 * STOPS * Math.max(0, left - 1)) + 1));
  };
}
/** A whole delivery, by the page: taken, driven, handed in, its paper shown. */
function deliver(job, way, by) {
  g.part('dress')?.mend?.();
  jobs.begin(job);
  drive.nitro = 0.6;
  frames(20);
  if (jobs.state().phase !== 'ready' || jobs.state().seconds) throw new Error(`${job}: the clock did not wait until the car was off`);
  const route = routeOf(job, WAYS[job][way]);
  // (Whoever means to go the other way than the car was put has turned it round before he sets off.)
  const [here, ahead] = [route.line[0], route.line[8]];
  if (Math.abs(wrap(Math.atan2(-(ahead.x - here.x), -(ahead.z - here.z)) - drive.heading)) > 2) drive.heading += Math.PI;
  const pilot = by === 'crude' || (by === 'slides' && job === 'rake') ? sliderFor(route) : by === 'slides' || by === 'taps' ? streetSlider(build, route.line, thingsOn(route), by === 'taps' ? FINGERS : THUMB) : by === 'wrecker' ? wreckerFor(route, job === 'storm' ? 0.34 : 0.2) : by === 'passer' ? wreckerFor(route, 0.09) : by === 'gentle' ? gentleFor(route, 45) : by === 'easy' ? gentleFor(route, 80) : by === 'level' ? levelFor(route) : driverFor(build, route, skillNamed(by));
  let [knocks, whole, top] = [[], 1, 0];
  let said = null;
  // (He is stuck when he has gone nowhere for a while: he backs out, as anyone would.)
  let [still, backs] = [0, -2];
  for (let t = 0; t < 240 && jobs.state().phase !== 'done'; t += DT) {
    hands = pilot(drive);
    const there = Math.hypot(drive.x - places[job].to.x, drive.z - places[job].to.z) < 3.4;
    still = Math.abs(drive.speed) < 0.7 && t > 2 && !there ? still + DT : 0;
    if (still > 0.8 && backs < -1.5) backs = 1.3;
    if ((backs -= DT) > 0) hands = { ...REST, brake: 1, steer: -hands.steer };
    g.step(DT, false);
    top = Math.max(top, drive.speed);
    said = jobs.state();
    if (said.whole < whole - 0.004) knocks.push(`${Math.round(drive.x)},${Math.round(drive.z)}`);
    whole = said.whole;
    if (said.phase === 'idle') break;
  }
  hands = null;
  if (said.phase !== 'done') return { job, way, by, done: false, at: [Math.round(drive.x), Math.round(drive.z)], ...said, places: undefined };
  if (!until(() => jobs.open, 4)) throw new Error(`${job}: no paper came`);
  const { bests } = jobs.state();
  jobs.show(false);
  frames(2);
  return { job, way, by, done: true, metres: Math.round(route.length), seconds: said.seconds, whole: said.whole, slides: said.slides, down: said.down, hurts: knocks.length, knocks, top: Math.round(top * 3.6), best: bests[job] };
}

const lines = [];
const wanted = VALLEY_JOBS.filter((job) => !asks.get('job') || asks.get('job') === job.name);
if (!asks.has('check')) {
  for (const job of wanted) {
    const drivers = asks.get('by')?.split(',') ?? (job.kind === 'sideways' ? ['slides'] : job.kind === 'trouble' ? ['passer', 'wrecker'] : job.name === 'bowls' ? ['gentle', 'easy', 'steady'] : job.name === 'carp' ? ['careful', 'level', 'steady', 'quick'] : ['careful', 'steady', 'quick']);
    const times = {};
    for (const way of Object.keys(WAYS[job.name]))
      for (const by of drivers) {
        const run = deliver(job.name, way, by);
        lines.push(run.done ? `${job.name} ${way}, ${by}: ${run.seconds} s for ${run.metres} m, ${Math.round(run.whole * 100)}% whole (hurt ${run.hurts} times${run.hurts ? `, at ${run.knocks.slice(0, 12).join(' ')}` : ''}), ${run.slides} slides, ${run.down} down, top ${run.top} km/h` : `${job.name} ${way}, ${by}: NOT FINISHED ${JSON.stringify(run)}`);
        // (The third mark is for whoever takes care, whichever way he goes: his is the slower of them.)
        if (run.done) times[by] = by === 'careful' ? Math.max(times[by] ?? 0, run.seconds) : Math.min(times[by] ?? Infinity, run.seconds);
      }
    lines.push(`  its marks now: ${job.marks.join(' / ')}${job.kind === 'careful' ? `, kettle ${job.bell} s` : job.kind === 'trouble' ? `, bell ${job.bell} s` : ''}${job.kind === 'clock' && times.quick ? `. By these drives: ${Math.ceil(times.quick * 1.06)} / ${Math.ceil(times.steady * 1.06)} / ${Math.ceil((times.careful ?? NaN) * 1.1)}` : ''}`);
  }
}

// ---- The checks: every way out of a job, and that none of them leaves anything standing about.
let wrong = 0;
const check = (so, what) => {
  if (!so) wrong++, lines.push(`WRONG: ${what}`);
};
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const press = async (button, what) => {
  const found = document.querySelector(button);
  check(found, `${what}: there is no button`);
  found?.click();
  await pause(400);
  frames(2);
};
if (!asks.get('job') && !asks.get('by')) {
  const others = () => JSON.stringify(Object.entries(localStorage).filter(([key]) => key !== 'isekai-valley-jobs').sort());
  const before = others();
  const drivenFor = (job, seconds) => {
    const pilot = driverFor(build, routeOf(job, Object.values(WAYS[job])[0]), skillNamed('steady'));
    for (let t = 0; t < seconds; t += DT) (hands = pilot(drive)), g.step(DT, false);
    hands = REST;
  };
  for (const { name } of VALLEY_JOBS) {
    jobs.begin(name);
    drivenFor(name, 3);
    let now = jobs.state();
    check(now.phase === 'on' && now.job === name && now.seconds > 1, `${name} is under way after three seconds of driving: ${now.phase}`);
    jobs.giveUp();
    now = jobs.state();
    check(now.phase === 'idle' && !now.job, `${name} is given up`);
    jobs.begin(name);
    frames(5);
    now = jobs.state();
    check(now.phase === 'ready' && now.seconds === 0 && now.whole === 1 && now.down === 0 && now.slides === 0, `${name} begins again from nothing`);
  }
  // Turning round where the load was put on, back and forth, is not on the clock.
  jobs.begin('eel');
  for (let t = 0; t < 6; t += DT) (hands = { ...REST, throttle: t % 2 < 1 ? 0.5 : 0, brake: t % 2 < 1 ? 0 : 0.6, steer: t % 2 < 1 ? 1 : -1 }), g.step(DT, false);
  hands = REST;
  check(jobs.state().phase === 'ready' && jobs.state().seconds === 0, `the clock waits while the car is turned round: ${jobs.state().phase}, ${jobs.state().seconds} s`);
  // A card in the middle of a job stops the clock and the car; and by its buttons: drive on, begin again, give up.
  const key = (code) => dispatchEvent(new KeyboardEvent('keydown', { code, key: code }));
  const { map } = g;
  const large = () => document.querySelector('#v-map').classList.contains('open');
  jobs.begin('eel');
  drivenFor('eel', 4);
  jobs.show(true);
  const { seconds } = jobs.state();
  const stood = { x: drive.x, z: drive.z, speed: drive.speed };
  frames(120);
  check(jobs.state().seconds === seconds, 'the clock stands while a card is open');
  check(drive.x === stood.x && drive.z === stood.z && drive.speed === stood.speed && stood.speed > 5, 'the car keeps its place and its speed behind the list');
  // (The page has been turned: one frame is drawn again, and then it waits as before.)
  dispatchEvent(new Event('resize'));
  frames(60);
  check(Math.hypot(drive.x - stood.x, drive.z - stood.z) < 1 && map.open, 'and still does when the page has been turned');
  // The list and the map: one at a time, and no key works behind the map.
  key('KeyM');
  check(large() && !jobs.open, 'the map shuts the list');
  key('KeyJ');
  key('Enter');
  await pause(120);
  check(large() && !jobs.open && jobs.state().job === 'eel', 'no key takes a job behind the map');
  key('Escape');
  check(!large() && !map.open, 'and Escape shuts the map');
  frames(2);
  check(jobs.state().phase === 'on', 'the job goes on after it');
  jobs.show(true);
  await press('#vj-cards .main', 'Drive on');
  check(!jobs.open && jobs.state().phase === 'on', 'Drive on goes on');
  jobs.show(true);
  await press('#vj-cards .plain[data-do=take]', 'Begin again');
  check(!jobs.open && jobs.state().phase === 'ready' && jobs.state().job === 'eel', 'Begin again begins again');
  jobs.show(true);
  await press('#vj-cards [data-do=up]', 'Give up');
  check(!jobs.open && jobs.state().phase === 'idle', 'Give up gives up');
  // Rescued from the river: the load is still there, a little the worse for it, and the job can be finished.
  jobs.begin('bowls');
  drivenFor('bowls', 7);
  g.place(150, -400, 0);
  until(() => Math.hypot(drive.x - 150, drive.z + 400) > 12, 12);
  let now = jobs.state();
  check(now.phase === 'on' && now.whole < 1 && now.whole > 0.5, `a rescue keeps the load: ${now.phase}, ${now.whole}`);
  lines.push(`rescued from (150, -400) to (${Math.round(drive.x)}, ${Math.round(drive.z)}), the load ${Math.round(now.whole * 100)}% whole`);
  g.place(0, -300, 0);
  frames(5);
  check(jobs.state().phase === 'on', 'and so does going back to the road');
  const pilot = driverFor(build, { ...routeOf('bowls', WAYS.bowls['over the arches']), line: routeOf('bowls', WAYS.bowls['over the arches']).line.filter((p) => p.z < -300) }, skillNamed('steady'));
  for (let t = 0; t < 60 && jobs.state().phase === 'on'; t += DT) (hands = pilot(drive)), g.step(DT, false);
  hands = REST;
  until(() => jobs.open, 4);
  check(jobs.open && jobs.state().bests.bowls, 'a job is finished after a rescue');
  // Its paper: again, and then on to the next.
  await press('#vj-cards [data-do=take]:not([data-with])', 'Again');
  check(jobs.state().phase === 'ready' && jobs.state().job === 'bowls', 'Again takes the same one');
  // Taken and shut again at once: it is not taken.
  jobs.giveUp();
  jobs.show(true);
  document.querySelector('#vj-cards [data-do=take]').click();
  key('Escape');
  await pause(200);
  check(jobs.state().phase === 'idle', 'Escape after Take it takes nothing');
  // Carried off by the map: it asks first, and the load stays behind.
  jobs.begin('bowls');
  drivenFor('bowls', 3);
  const leapt = { x: drive.x, z: drive.z };
  map.show(true);
  await press('#v-map .list div:not(.tally) button:not([hidden])', 'A place on the map');
  check(large() && !document.querySelector('#v-map .ask').hidden && drive.x === leapt.x && drive.z === leapt.z, 'the map asks before it leaves a load behind');
  await press('#v-map [data-do=keep]', 'Keep the load');
  key('Escape');
  frames(2);
  check(jobs.state().phase === 'on' && drive.z !== leapt.z, 'the load is kept, and the car drives on');
  map.show(true);
  await press('#v-map .list div:not(.tally) button:not([hidden])', 'A place on the map');
  await press('#v-map [data-do=leave]', 'Leave it');
  now = jobs.state();
  check(now.phase === 'idle' && !jobs.open && !large() && Math.hypot(drive.x - leapt.x, drive.z - leapt.z) > 100, `a jump by the map leaves the load: ${now.phase}`);
  // Handed in, and another taken before the paper has come: what it came to is kept.
  localStorage.removeItem('isekai-valley-jobs');
  jobs.begin('ice');
  drivenFor('ice', 2);
  g.place(places.ice.to.x, places.ice.to.z, 0);
  until(() => jobs.state().phase === 'done', 4);
  jobs.show(true);
  check(jobs.open && jobs.state().phase === 'idle' && document.querySelector('#vj-cards .end'), 'Jobs shows the paper that is due, and not the list');
  jobs.begin('eel');
  check(JSON.parse(localStorage.getItem('isekai-valley-jobs'))?.ice, 'what was handed in is kept');
  jobs.show(false);
  // Late for the bell: said as what it is.
  jobs.begin('market');
  drivenFor('market', 1);
  jobs.broke({ what: 'a run file', worth: 70, x: 0, z: -580 });
  hands = REST;
  until(() => jobs.open, valleyJob('market').bell + 3);
  check(document.querySelector('#vj-cards .word')?.textContent.startsWith('Too late') && document.querySelector('#vj-cards').textContent.includes('¥3,600'), `late for the bell is a fifth: ${document.querySelector('#vj-cards').textContent}`);
  jobs.show(false);
  // A slide that is not paid for is told why.
  const slide = (held) => {
    for (let t = 0; t < held; t += DT) (drive.slip = 0.5), (drive.speed = 12), (drive.x -= Math.sin(drive.heading) * 12 * DT), (drive.z -= Math.cos(drive.heading) * 12 * DT), jobs.stepped(DT);
    for (let t = 0; t < 0.4; t += DT) (drive.slip = 0), (drive.x -= Math.sin(drive.heading) * 12 * DT), (drive.z -= Math.cos(drive.heading) * 12 * DT), jobs.stepped(DT);
    return document.querySelector('#vj-news').textContent;
  };
  jobs.begin('umbrellas');
  g.place(0, -200, 0);
  frames(2);
  // (Under way first: from rest to 12 m/s in one step is a knock.)
  slide(0);
  const slides = [slide(0.6), slide(1), slide(1)];
  check(/Too short/.test(slides[0]) && /Clean/.test(slides[1]) && /here already/.test(slides[2]), `each slide is told of: ${slides.join(' / ')}`);
  jobs.giveUp();
  frames(40);
  // Where the work is not on the way to the door, the line says so first; and a load brought there with nothing done for it opens no further work.
  jobs.begin('rake');
  frames(10);
  const line = () => document.querySelector('#vj-line .to').textContent;
  check(line() === 'the dunes', `the rake leads to the dunes first: ${line()}`);
  g.place(1150, 1290, 90);
  frames(20);
  for (let v = 2; v < 12; v += 0.2) (drive.speed = v), (drive.x -= Math.sin(drive.heading) * v * DT), (drive.z -= Math.cos(drive.heading) * v * DT), jobs.stepped(DT);
  slide(1);
  check(jobs.state().slides === 1 && line() === 'the mender', `after a slide on the sand it leads home: ${jobs.state().slides}, ${line()}`);
  const { done: doneBefore } = jobs.state();
  jobs.begin('rake');
  drivenFor('rake', 2);
  g.place(places.rake.to.x, places.rake.to.z, 0);
  hands = REST;
  until(() => jobs.open, 6);
  check(jobs.open && jobs.state().bests.rake?.paid > 0 && jobs.state().done === doneBefore, `brought and not raked, it is paid for and does not count: ${jobs.state().done}, before ${doneBefore}`);
  jobs.show(false);
  frames(40);
  // Stopping in a ring offers its load, once; and shutting the paper is no for as long as the car stands there.
  g.place(places.umbrellas.from.x, places.umbrellas.from.z, -90);
  frames(60);
  check(jobs.open, 'a car that stops in a ring is offered the load');
  jobs.show(false);
  frames(90);
  check(!jobs.open, 'and is not asked twice');
  // Whatever stands under the key, the jobs begin.
  const { readBests } = await import('/src/valley/jobsBest.ts');
  const kept = localStorage.getItem('isekai-valley-jobs');
  for (const rubbish of ['', '{"ice":{"mark":-1,"paid":5}}', '{', 'null', '7', '[]', '"x"', '{"eel":null}', '{"eel":{"mark":9,"paid":"a"},"none":{"mark":0,"paid":1}}', '{"eel":[1]}']) {
    localStorage.setItem('isekai-valley-jobs', rubbish);
    check(Object.keys(readBests()).length === 0, `rubbish is not taken for a result: ${rubbish}`);
  }
  if (kept) localStorage.setItem('isekai-valley-jobs', kept);
  check(!kept || readBests().ice, 'the best is kept');
  check(others() === before, 'nothing else that is kept was touched');
  lines.push(wrong ? `${wrong} CHECKS FAILED` : 'All checks hold.');
}
return lines.join('\n');
