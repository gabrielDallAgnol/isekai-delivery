/**
 * Who drives in the runs of the deliveries (valley_jobs.js, valley_board.js), besides the bench's own three
 * (src/bench/driver.ts): one who slides, one who drives at things, one who minds bowls and one who minds water. Each
 * is made for a route, a line of points two metres apart with the room on either side, and says at every step what his
 * hands do. It is no run of its own: `const { ... } = await import('/scripts/runs/lib/valley_drivers.js')`.
 */
import { driverFor, skillNamed } from '/src/bench/driver.ts';
import { valleyJob } from '/src/valley/jobsList.ts';

export const DT = 1 / 60;
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const REST = { steer: 0, throttle: 0, brake: 0, handbrake: 0, nitro: false, reset: false };
/** `g` is the page, `build` the car (src/bench/rig.ts). */
export function driversOn(g, build) {
const { drive, land, jobs, obstacles } = g;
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
  // (`swings`: on any straight with room for it he does as on the avenue, well away from the corners.)
  if (route.swings)
    for (let i = 14; i < line.length - 34; i++) {
      if (corners.some((c) => Math.abs(c.i - i) < 34)) continue;
      const stretch = line.slice(i - 8, i + 28);
      if (Math.abs(wrap(way(i + 26) - way(i - 8))) > 0.22 || stretch.some((p, k) => p.half < (route.wide ?? 4.2) || Math.abs(wrap(way(i - 8 + k) - way(i))) > 0.3)) continue;
      corners.push({ i, turn: -1, way: way(i), swing: true });
    }
  corners.sort((a, b) => a.i - b.i);
  let now = null;
  return () => {
    let asked = follow.go();
    while (corners[0] && corners[0].i < follow.at) corners.shift();
    const next = corners[0];
    if (next?.swing && next.i - follow.at < 20) {
      const ahead = line[follow.at + 8];
      // (From the left side of the street, since he swings her to the right.)
      const [left, h] = [Math.min(3.4, ahead.half - 1.7), way(next.i)];
      asked = route.name === 'rake' ? follow.to(ahead.x, ahead.z, 17) : route.swings ? follow.to(ahead.x - Math.cos(h) * left, ahead.z + Math.sin(h) * left, route.pace ?? 14) : follow.to(ahead.x - 5.5, ahead.z, 21);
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
/**
 * One who has a whole part of the valley to be let loose in, and no street of his own: he follows a way that goes round
 * what stands there (valley_board.js), takes whatever can break within reach on the way, and turns round between the
 * houses where it leads back.
 */
function roamerFor(route, sees) {
  const follow = followerFor(route, 8, 17);
  const { counts, bell } = valleyJob(route.name);
  const there = (x, z) => x > counts.x[0] && x < counts.x[1] && z > counts.z[0] && z < counts.z[1];
  const left = new Set();
  let [aim, tried, turning] = [null, 0, null];
  return () => {
    const asked = follow.go();
    const [fx, fz] = [-Math.sin(drive.heading), -Math.cos(drive.heading)];
    const { line } = route;
    // (Where the way leads a few metres on, beside where the nose points.)
    const on = line[Math.min(line.length - 1, follow.at + 5)];
    const off = wrap(Math.atan2(-(on.x - drive.x), -(on.z - drive.z)) - drive.heading);
    if (!turning && Math.abs(off) > 1.9 && Math.abs(drive.speed) < 9) turning = { back: true, t: 0, gone: 0 };
    if (turning) {
      if (Math.abs(off) < 0.6 || turning.all > 9) turning = null;
      else {
        turning.t += DT;
        turning.all = (turning.all ?? 0) + DT;
        turning.gone += Math.abs(drive.speed) * DT;
        if (turning.gone > 2.6 || (turning.t > 0.8 && Math.abs(drive.speed) < 0.2)) turning = { back: !turning.back, t: 0, gone: 0, all: turning.all };
        const hand = -Math.sign(off);
        if (turning.back) return drive.speed > 0.3 ? { ...REST, brake: 1, steer: hand } : { ...REST, brake: drive.speed < -3 ? 0 : 0.8, steer: -hand };
        return drive.speed < -0.3 ? { ...REST, throttle: 0.8, steer: -hand } : { ...REST, throttle: drive.speed > 3 ? 0 : 0.7, steer: hand };
      }
    }
    if (aim && ((tried += DT) > 2 || !obstacles.nearPosts.includes(aim) || (aim.x - drive.x) * fx + (aim.z - drive.z) * fz < 1)) left.add(aim), (aim = null);
    const way = line[follow.at];
    if (!aim && Math.hypot(way.x - drive.x, way.z - drive.z) < 4 && jobs.state().seconds < bell - 5 - ((line.length - follow.at) * 2) / 18)
      for (const post of obstacles.nearPosts) {
        const [dx, dz] = [post.x - drive.x, post.z - drive.z];
        const along = dx * fx + dz * fz;
        if (post.soft && !left.has(post) && there(post.x, post.z) && along > 5 && along < 24 && Math.abs(dx * fz - dz * fx) < along * sees && (!aim || along < aim.along)) (aim = post), (aim.along = along), (tried = 0);
      }
    return aim ? follow.to(aim.x, aim.z, 13) : asked;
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
/**
 * One who minds whatever is on the roof, on any way: as the careful one, never over 60, and slow over every crest that he
 * can see ahead, since a load comes down hard behind one that is taken fast (jobs.ts).
 */
function minderFor(route) {
  const drives = driverFor(build, route, skillNamed('careful'));
  const { line } = route;
  const high = line.map((p) => land.height(p.x, p.z));
  const crest = line.map((_, i) => {
    const [a, b, c] = [high[Math.max(0, i - 3)], high[i], high[Math.min(line.length - 1, i + 3)]];
    return b - a > 0.35 && b - c > 0.35;
  });
  let at = 0;
  return () => {
    for (let i = at, best = Infinity; i < Math.min(line.length, at + 30); i++) {
      const far = Math.hypot(line[i].x - drive.x, line[i].z - drive.z);
      if (far < best) (best = far), (at = i);
    }
    const asked = drives(drive);
    const over = crest.slice(at, at + 12).some(Boolean) ? drive.speed - 42 / 3.6 : -1;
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
return { followerFor, sliderFor, wreckerFor, gentleFor, levelFor, minderFor, roamerFor };
}
