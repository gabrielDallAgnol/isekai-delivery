// npm run play -- "?town&hour=day&blind&quality=low&part=drag" run=scripts/runs/watch.js   The town's watch from a command (src/town/watch.ts; docs/town.md, "The watch"). `&part=name` runs one part (or several, with commas), none runs all the parts that print numbers: drag (what one and two on the car cost, and the slide that throws them off), caught (two for four seconds, three at once, R), line (a pair across the street: straight, slid and wide, below and above three marks), never (bad driving at everyone: how near anyone ever was), away (out of the south gate below three marks), parked (a car that will not move), rider (one rider on the car's tracks). `&part=view` takes the pictures instead (run it with size=390x844 and without &blind): scratch/shots/watch_*.jpg.
g.names(false);
const W = g.world.part('watch');
if (!W || !W.there) return 'There is no watch here: it needs a town with people in it.';
const { drive, trouble } = g;
const part = new URLSearchParams(location.search).get('part');
const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code }));
let down = [];
const keys = (held) => {
  const want = held ? held.split('+') : [];
  for (const code of down) if (!want.includes(code)) key(code, false);
  for (const code of want) if (!down.includes(code)) key(code, true);
  down = want;
};
/** Step without drawing, until something is so or so many seconds have gone by; the seconds it took. */
const frames = (seconds, until) => {
  let i = 0;
  for (; i < Math.round(seconds * 60) && !until?.(); i++) g.step(1 / 60, false);
  return i / 60;
};
const fresh = (x, z, degrees) => {
  keys('');
  W.test.reset();
  W.test.noCatch = false;
  W.test.rest = false;
  trouble.calm();
  g.place(x, z, degrees);
  frames(0.6);
};
const deg = (r) => +((r * 180) / Math.PI).toFixed(1);
const r2 = (v) => +v.toFixed(2);
const speed = () => Math.hypot(g.world.way.vx, g.world.way.vz);
const stat = () => W.state().stats;
const states = () => W.list().filter((who) => who.shown).map((who) => `${who.kind} ${who.state}`);
const out = {};

// ---- What a hook costs, and the slide that throws it off.
const drag = () => {
  const got = {};
  fresh(0, 90, 0);
  W.test.rest = true;
  W.test.noCatch = true;
  keys('KeyW');
  frames(12, () => speed() >= 15);
  W.test.hook(1);
  frames(3);
  got['one on, 3 s later (m/s; wanted 11.7 within 1)'] = r2(speed());
  W.test.reset();
  W.test.rest = true;
  W.test.noCatch = true;
  W.test.hook(2);
  frames(3);
  got['two on, 3 s later (m/s; wanted 7.0 within 1)'] = r2(speed());
  const before = stat().thrownOff;
  let slipMost = 0;
  keys('KeyW+KeyA+Space');
  const took = frames(3, () => ((slipMost = Math.max(slipMost, Math.abs(drive.slip))), W.hooks === 0));
  got['W+A+Space: seconds until nobody is on (wanted 0.8 or less)'] = r2(took);
  got['hooks then'] = W.hooks;
  got['speed as they came off (m/s)'] = r2(speed());
  // (Then straightened: W and a moment of the other way.)
  keys('KeyW+KeyD');
  frames(0.3);
  keys('KeyW');
  frames(Math.max(0, 1.7 - took), () => ((slipMost = Math.max(slipMost, Math.abs(drive.slip))), false));
  got['greatest slip (degrees; wanted over 10)'] = deg(slipMost);
  got['speed 2 s after the slide began (m/s; hoped 9 or more)'] = r2(speed());
  got['thrown off (wanted 2)'] = stat().thrownOff - before;
  got.states = states();
  got.stats = stat();
  keys('');
  return got;
};

// ---- Caught: two for four seconds, three at once, and R.
const caughtPart = () => {
  const got = {};
  const start = g.world.plan.start;
  fresh(0, 60, 0);
  W.test.rest = true;
  const broken = JSON.stringify(g.breaking.broken());
  keys('KeyW');
  frames(3);
  keys('');
  W.test.call(23);
  W.test.hook(2);
  const until = frames(8, () => W.state().caughtFor >= 0);
  got['two on, no keys: caught after (s; wanted 4.0 within 0.1)'] = r2(until);
  let least = Infinity;
  let stopped = -1;
  let t = 0;
  frames(2.5, () => {
    least = Math.min(least, drive.speed);
    if (stopped < 0 && Math.abs(drive.speed) < 0.3) stopped = t;
    t += 1 / 60;
    return false;
  });
  got['stopped (under 0.3 m/s) so long after (s; wanted under 1.5)'] = r2(stopped);
  got['slowest it went (m/s; wanted never under -0.2)'] = r2(least);
  got['the card'] = W.state().card;
  frames(1.0);
  got['3.5 s after: metres from the top of the pass (wanted under 1)'] = r2(Math.hypot(drive.x - start.x, drive.z - start.z));
  got['heat, hooks, figures shown (wanted 0, 0, 0)'] = [r2(trouble.heat), W.hooks, states().length];
  got['fines in yen, caught (wanted 11500, 1)'] = [W.fines, W.caught];
  got['what happened'] = W.state().happened;
  got['broken things unchanged'] = JSON.stringify(g.breaking.broken()) === broken;
  // Three at once.
  fresh(0, 60, 0);
  W.test.rest = true;
  keys('KeyW');
  frames(2);
  W.test.hook(3);
  frames(1 / 60);
  got['three on: caught on that frame'] = W.state().caughtFor >= 0;
  keys('');
  frames(4);
  // R while they are out.
  fresh(0, 17, 0);
  W.test.call(12);
  frames(0.5);
  const was = W.caught;
  got['called out by 12 of trouble'] = W.out;
  key('KeyR', true);
  key('KeyR', false);
  frames(0.2);
  got['R while they are out: caught +1, fines, metres from the top of the pass'] = [W.caught - was, W.fines, r2(Math.hypot(drive.x - start.x, drive.z - start.z))];
  got['and they are out afterwards'] = W.out;
  return got;
};

// ---- A pair across the main street at z = 30, the car coming north from z = 110.
const linePart = () => {
  const got = {};
  for (const heat of [16, 31]) {
    for (const how of ['straight', 'slid', 'slid early', 'wide']) {
      fresh(how === 'wide' ? 4.2 : 0, 110, 0);
      W.test.noCatch = true;
      W.test.line(0, 30, 0);
      const broken = g.state().broken;
      const said = {};
      let hookedAt = -1;
      let letGoAt = -1;
      let t = 0;
      let least = Infinity;
      let after = -1;
      let slidFrom = -1;
      let atLine = 0;
      let most = 0;
      keys('KeyW');
      frames(16, () => {
        trouble.heat = heat;
        trouble.quiet = 0;
        // (The slide the brief asked for: from 0.6 s before the nose reaches the line, for 0.5 s. And one begun in good time: from 1.3 s before, for 1 s.)
        const early = how === 'slid early';
        if ((how === 'slid' || early) && slidFrom < 0 && drive.z - 2.25 - 30 <= (early ? 1.3 : 0.6) * speed()) {
          slidFrom = t;
          keys('KeyW+KeyA+Space');
        }
        if (slidFrom >= 0 && down.length === 3 && t - slidFrom >= (early ? 1 : 0.5)) keys('KeyW');
        if (!atLine && drive.z <= 30) atLine = speed();
        if (drive.z < 34) least = Math.min(least, speed());
        most = Math.max(most, W.hooks);
        if (hookedAt < 0 && W.hooks > 0) hookedAt = t;
        if (hookedAt >= 0 && letGoAt < 0 && W.hooks === 0) letGoAt = t;
        if (hookedAt >= 0 && after < 0 && t - hookedAt >= 3) after = speed();
        t += 1 / 60;
        return drive.z < -100 || (hookedAt >= 0 && t - hookedAt > 5.6) || (hookedAt < 0 && drive.z < -20);
      });
      const s = stat();
      said['speed at the line'] = r2(atLine);
      said['most on at once'] = most;
      said.hooks = s.hooks;
      said.leaps = s.leaps;
      said['forced leaps'] = s.forcedLeaps;
      if (hookedAt >= 0) said['speed 3 s after the hook'] = r2(after);
      if (hookedAt >= 0) said['let go after (s)'] = letGoAt < 0 ? 'still on' : r2(letGoAt - hookedAt);
      if (how !== 'straight' && how !== 'wide') said['least speed from the line on'] = r2(least);
      said['nearest, before and after anyone moved'] = [s.nearest, s.nearestAfter, s.nearestWas];
      said['put out, over, hidden'] = [s.putOut, s.over, s.hidden];
      said['frames in a wall, in a post'] = [s.insideWalls, s.insidePosts];
      const now = g.state().broken;
      said['broken on the way'] = JSON.stringify(now) === JSON.stringify(broken) ? 'nothing' : now;
      got[`heat ${heat}, ${how}`] = said;
      keys('');
    }
  }
  return got;
};

// ---- Bad driving at everyone: how near anyone ever was.
const neverPart = () => {
  const got = {};
  fresh(0, 17, 0);
  W.test.noCatch = true;
  W.test.call(45);
  /** Steer at the nearest figure that is shown and not on the car. (Two seconds against a wall and the car is put back in the middle of the street, or the rest of the time tests nothing.) */
  let still = 0;
  let putBack = 0;
  const at = (t, pace) => {
    trouble.heat = 45;
    still = speed() < 0.5 ? still + 1 / 60 : 0;
    if (still > 2) {
      g.place(0, Math.max(-100, Math.min(100, drive.z)), drive.z > 0 ? 0 : 180);
      still = 0;
      putBack++;
    }
    let best = null;
    let far = Infinity;
    for (const who of W.list()) {
      if (!who.shown || who.state === 'hooked') continue;
      const d = Math.hypot(who.x - drive.x, who.z - drive.z);
      if (d < far) [far, best] = [d, who];
    }
    const held = [];
    if (!pace || speed() < pace) held.push('KeyW');
    if (best) {
      const want = Math.atan2(-(best.x - drive.x), -(best.z - drive.z));
      const turn = Math.atan2(Math.sin(want - drive.heading), Math.cos(want - drive.heading));
      if (turn > 0.06) held.push('KeyA');
      else if (turn < -0.06) held.push('KeyD');
    }
    if (!pace && Math.floor(t / 2) % 2) held.push('Space');
    keys(held.join('+'));
  };
  let t = 0;
  frames(60, () => (at(t, 0), (t += 1 / 60), false));
  got['after 60 s at whoever is nearest, Space on alternate 2 s'] = { ...stat(), putBackInTheStreet: putBack };
  t = 0;
  frames(30, () => (at(t, 5), (t += 1 / 60), false));
  got['after 30 s more of the same at 5 m/s'] = { ...stat() };
  keys('');
  g.place(24, -36, 0);
  frames(0.6);
  keys('KeyW+KeyA+Space');
  frames(20, () => ((trouble.heat = 45), false));
  got['after 20 s of W+A+Space in the square'] = { ...stat() };
  // Backing at a man who is standing at his mark.
  keys('');
  frames(1);
  const set = W.list().find((who) => who.shown && who.state === 'set');
  if (set) {
    const south = set.z > drive.z ? 1 : -1;
    g.place(set.x, set.z - south * 14, south > 0 ? 0 : 180);
    frames(0.6);
    keys('KeyS');
    frames(10, () => ((trouble.heat = 45), false));
    got['after 10 s backing at a man at his mark'] = { ...stat() };
  } else got['backing at a man at his mark'] = `nobody was at a mark: ${states().join(', ')}`;
  keys('');
  got.states = states();
  got['what happened'] = W.state().happened;
  return got;
};

// ---- Out of the south gate below three marks: a clumsy driver on keys, no handbrake, five starts.
const awayPart = () => {
  const got = {};
  const road = g.road;
  for (const startX of [-1, -0.5, 0, 0.5, 1]) {
    fresh(startX, -5, 180);
    W.test.call(16);
    const said = {};
    let t = 0;
    let most = 0;
    let passedGate = -1;
    let letGoZ = null;
    let gaveUp = -1;
    let wasOn = false;
    frames(70, () => {
      // Down the main street, then along the road beyond the gate: at a point a little way on.
      let aimX = 0;
      let aimZ = drive.z + 14;
      if (drive.z > 100) {
        let best = Infinity;
        for (const p of road) {
          const far = Math.hypot(p.x - drive.x, p.z - drive.z);
          if (p.z > drive.z + 6 && far < best) [best, aimX, aimZ] = [far, p.x, p.z];
        }
      }
      const want = Math.atan2(-(aimX - drive.x), -(aimZ - drive.z));
      const turn = Math.atan2(Math.sin(want - drive.heading), Math.cos(want - drive.heading));
      keys(['KeyW', turn > 0.07 ? 'KeyA' : turn < -0.07 ? 'KeyD' : ''].filter(Boolean).join('+'));
      most = Math.max(most, W.hooks);
      if (wasOn && W.hooks === 0 && letGoZ === null) letGoZ = r2(drive.z);
      wasOn = W.hooks > 0;
      if (passedGate < 0 && drive.z >= 110) passedGate = t;
      if (gaveUp < 0 && W.escapes > 0) gaveUp = t;
      t += 1 / 60;
      return gaveUp >= 0 || W.caught > 0;
    });
    said['most on at once (wanted 1 or fewer)'] = most;
    said['hooks in all'] = stat().hooks;
    said['he let go at z (wanted by 135)'] = letGoZ;
    said['given up so long after z = 110 (s; wanted within 25)'] = gaveUp < 0 ? 'not in 70 s' : r2(gaveUp - passedGate);
    said['caught (wanted 0)'] = W.caught;
    said['heat after (wanted 8 or less)'] = r2(trouble.heat);
    said['car at'] = [r2(drive.x), r2(drive.z)];
    said['nearest, before and after anyone moved'] = [stat().nearest, stat().nearestAfter, stat().nearestWas];
    said['put out, over, hidden'] = [stat().putOut, stat().over, stat().hidden];
    got[`start ${startX} m off the middle`] = said;
    keys('');
  }
  return got;
};

// ---- A car that will not move: called out by 12 of trouble where it stands, in the main street and in two other places.
const parkedPart = () => {
  const got = {};
  for (const [x, z] of [[0, 17], [0, 30], [-20, -12]]) {
    fresh(x, z, x ? 90 : 0);
    W.test.call(12);
    const said = {};
    let t = 0;
    let set = -1;
    let hooked = -1;
    frames(40, () => {
      if (set < 0 && W.list().filter((who) => who.state === 'set').length >= 2) set = t;
      if (hooked < 0 && W.hooks > 0) hooked = t;
      t += 1 / 60;
      return W.caught > 0;
    });
    said['two at their mark after (s)'] = set < 0 ? 'never' : r2(set);
    said['first hook after (s; wanted within 9)'] = hooked < 0 ? 'never' : r2(hooked);
    said['caught after (s; wanted within 14, or 20)'] = W.caught ? r2(t) : `not in 40 s: ${states().join(', ')}`;
    said['townspeople out of doors then'] = g.state().people?.out;
    said['nearest, before and after anyone moved'] = [stat().nearest, stat().nearestAfter];
    said['put out, over, hidden; frames in a wall, in a post'] = [stat().putOut, stat().over, stat().hidden, stat().insideWalls, stat().insidePosts];
    got[`parked at (${x}, ${z})`] = said;
  }
  return got;
};

// ---- One rider on the car's tracks: he comes up to the bow, hooks on, and his horse rears in a slide.
const riderPart = () => {
  const got = {};
  fresh(0, 95, 0);
  W.test.noCatch = true;
  keys('KeyW');
  frames(12, () => speed() >= 12);
  W.test.rider(25);
  let t = 0;
  let hookedAt = -1;
  let fastest = 0;
  const seen = {};
  frames(14, () => {
    const rider = W.list().find((who) => who.kind === 'rider');
    seen[rider.state] = (seen[rider.state] || 0) + 1;
    fastest = Math.max(fastest, rider.speed);
    // (Held to 12 m/s, as a car in a bend or with a man on it would be.)
    keys(speed() < 12 ? 'KeyW' : '');
    if (hookedAt < 0 && W.hooks > 0) hookedAt = t;
    t += 1 / 60;
    return hookedAt >= 0 || drive.z < -100;
  });
  got['from 25 m behind a car at 12 m/s: hooked at the bow after (s)'] = hookedAt < 0 ? 'never' : r2(hookedAt);
  got['frames in each state on the way'] = seen;
  got['his greatest speed (m/s)'] = r2(fastest);
  keys('KeyW');
  frames(3);
  got['speed 3 s after, W held (m/s; wanted 11.7 within 1)'] = r2(speed());
  const before = stat().spooks;
  keys('KeyW+KeyA+Space');
  const took = frames(3, () => W.hooks === 0);
  got['W+A+Space: thrown after (s; wanted 0.8 or less)'] = r2(took);
  got['spooks'] = stat().spooks - before;
  frames(0.5);
  got['half a second on'] = states();
  keys('KeyW');
  frames(3);
  const rider = W.list().find((who) => who.kind === 'rider');
  got['3.5 s after the slide: he is this far from the car (m), and'] = [r2(Math.hypot(rider.x - drive.x, rider.z - drive.z)), rider.state];
  got.stats = stat();
  keys('');
  return got;
};

// ---- Pictures, on whatever size the page is.
const viewPart = async () => {
  const got = {};
  fresh(0, 52, 0);
  W.test.noCatch = true;
  W.test.line(0, 30, 0);
  frames(0.3);
  await shot('watch_1_line_ahead');
  fresh(0, 80, 0);
  W.test.rest = true;
  W.test.noCatch = true;
  keys('KeyW');
  frames(2.5);
  W.test.hook(1);
  frames(0.7);
  await shot('watch_2_one_hooked');
  got['one on: speed'] = r2(speed());
  // (Two: one at each flank.)
  W.test.reset();
  W.test.rest = true;
  W.test.noCatch = true;
  W.test.hook(2);
  frames(0.6);
  await shot('watch_3_two_hooked');
  got['two on: speed'] = r2(speed());
  got['words'] = W.state().words;
  fresh(0, 80, 0);
  W.test.rest = true;
  W.test.noCatch = true;
  keys('KeyW');
  frames(2.5);
  W.test.hook(1, 'rider');
  frames(0.7);
  await shot('watch_4_rider_at_the_bow');
  keys('KeyW+KeyA+Space');
  frames(2, () => W.hooks === 0);
  frames(0.12);
  await shot('watch_5_horse_rearing');
  got['after the slide'] = states();
  // From the roadside, so that the rearing is seen whole.
  const rider = W.list().find((who) => who.kind === 'rider');
  g.view([rider.x + 7, 2.2, rider.z + 9, rider.x, 1.4, rider.z]);
  frames(0.25);
  await shot('watch_6_horse_rearing_from_the_roadside');
  g.view(null);
  keys('');
  // The card: left on the page, for a picture of the whole page (screen=name after run=).
  fresh(0, 60, 0);
  W.test.rest = true;
  keys('KeyW');
  frames(2);
  keys('');
  W.test.call(23);
  W.test.hook(3);
  frames(0.9);
  await shot('watch_7_caught');
  got['the card'] = W.state().card;
  return got;
};

const parts = { drag, caught: caughtPart, line: linePart, never: neverPart, away: awayPart, parked: parkedPart, rider: riderPart, view: viewPart };
const wanted = part ? part.split(',') : ['drag', 'caught', 'line', 'never', 'away', 'parked', 'rider'];
for (const name of wanted) if (!parts[name]) return `No such part: ${name}. There are: ${Object.keys(parts).join(', ')}.`;
for (const name of wanted) {
  try {
    out[name] = await parts[name]();
  } catch (error) {
    out[name] = `it threw: ${error?.stack ?? error}`;
    keys('');
  }
}
keys('');
return out;
