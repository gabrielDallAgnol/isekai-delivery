// npm run play -- "?town&hour=day" run=scripts/runs/animals.js   The animals and the traffic from a command: a farmyard with its hens; the scatter in three frames (before, the flutter, after) at 5 m/s and at 16; an ox cart on the pass road pulled in as the car goes by, from behind the car and from the side; a pack horse from the side; the dog running alongside. Pictures in scratch/shots/animals_*.jpg. What is returned is the numbers in docs/town.md, "Animals and traffic": how near anything ever was to the car in a minute of weaving up and down the main street and a minute down the pass road at 18 m/s, how many scattered or pulled in, how often the last rule was used, and what a frame costs. "&only=hens,traffic,dog,minute,cost" does only those parts; "&blind" draws only the pictures; "&quality=low" gives a phone's numbers; "&animals=0" leaves the animals out, for the cost before them ("&only=cost"); "&tag=phone" names the pictures phone_*.jpg. On the real pass ("?pass") only the traffic and the pass's minute are done.
g.names(false);
const { drive, world } = g;
const asks = new URLSearchParams(location.search);
const tag = asks.get('tag') ?? 'animals';
const only = (asks.get('only') ?? 'hens,traffic,dog,minute,cost').split(',');
const animals = world.part('animals');
const out = {};
const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code }));
let down = [];
const keys = (held) => {
  const want = held ? held.split('+') : [];
  for (const code of down) if (!want.includes(code)) key(code, false);
  for (const code of want) if (!down.includes(code)) key(code, true);
  down = want;
};
const frames = (seconds, until) => {
  for (let i = 0; i < Math.round(seconds * 60) && !until?.(); i++) g.step(1 / 60, false);
};
/** Straight on at one speed, as no driver can: until something is so or so many seconds have gone by. */
const on = (speed, seconds, until) => {
  for (let i = 0; i < Math.round(seconds * 60) && !until?.(); i++) {
    drive.speed = speed;
    g.step(1 / 60, false);
  }
};
const inWall = (x, z, room) => world.breaking.blocks.some((b) => Math.abs((x - b.x) * Math.cos(b.angle) - (z - b.z) * Math.sin(b.angle)) < b.halfW + room && Math.abs((x - b.x) * Math.sin(b.angle) + (z - b.z) * Math.cos(b.angle)) < b.halfD + room) || world.plan.posts.some((p) => Math.hypot(p.x - x, p.z - z) < p.radius + room);
const heading = (dx, dz) => Math.atan2(-dx, -dz) * 57.2958;
const round = (stats) => Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, typeof v === 'number' && Number.isFinite(v) ? +v.toFixed(2) : v === Infinity ? 'never' : v]));

// ---- What a frame costs, from the car where it starts and in the main street.
if (only.includes('cost')) {
  frames(0.5);
  g.step(1 / 60);
  const a = g.state();
  out.costAtStart = { calls: a.calls, triangles: a.triangles, animals: a.animals?.shown ?? 'none' };
  if (!world.pass) {
    g.place(0, 34, 0);
    frames(0.5);
    g.step(1 / 60);
    const b = g.state();
    out.costInStreet = { calls: b.calls, triangles: b.triangles, animals: b.animals?.shown ?? 'none' };
  }
}
if (!animals || !animals.list().length) return { ...out, said: 'No animals here.' };
out.there = { ...world.state().animals };
const hensOf = (flock) => animals.list().filter((a) => a.kind === 'hen' && Math.hypot(a.x - flock.x, a.z - flock.z) < 12);

// ---- A farmyard, and the scatter.
if (only.includes('hens') && animals.flocks().length) {
  const flocks = animals.flocks();
  out.flocks = flocks.map((f) => `${f.hens} ${f.where} at ${f.x}, ${f.z}`);
  const yard = flocks.filter((f) => f.where === 'farmyard').sort((a, b) => b.hens - a.hens)[0] ?? flocks[0];
  // A way in to it that is clear for the car: thirty metres before it and twelve beyond.
  let way = null;
  for (let k = 0; k < 16 && !way; k++) {
    const a = (k * Math.PI) / 8;
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    let clear = true;
    for (let d = -34; d <= 14 && clear; d += 1) if (inWall(yard.x + dx * d, yard.z + dz * d, 1.4)) clear = false;
    if (clear) way = { dx, dz };
  }
  if (way) {
    const { dx, dz } = way;
    const side = (far, high, along = 0) => [yard.x - dz * far + dx * along, world.ground(yard.x, yard.z) + high, yard.z + dx * far + dz * along, yard.x, world.ground(yard.x, yard.z) + 0.3, yard.z];
    g.place(yard.x - dx * 30, yard.z - dz * 30, heading(dx, dz));
    frames(3);
    g.view(side(7.5, 1.5, -3));
    await shot(`${tag}_1_yard`);
    g.view(null);
    g.place(yard.x - dx * 14, yard.z - dz * 14, heading(dx, dz));
    frames(1.5);
    await shot(`${tag}_2_yard_from_car`);
    for (const speed of [5, 16]) {
      frames(14);
      g.place(yard.x - dx * (speed * 2.6 + 8), yard.z - dz * (speed * 2.6 + 8), heading(dx, dz));
      on(speed, 0.3);
      animals.reset();
      g.view(side(8.5, 1.6, 2));
      await shot(`${tag}_3_scatter_${speed}_1_before`);
      const up = () => hensOf(yard).some((h) => h.doing === 'burst');
      on(speed, 8, up);
      const nose = Math.hypot(drive.x - yard.x, drive.z - yard.z) - 2.25;
      on(speed, 0.28);
      await shot(`${tag}_3_scatter_${speed}_2_flutter`);
      on(speed, 6, () => (drive.x - yard.x) * dx + (drive.z - yard.z) * dz > 9);
      await shot(`${tag}_3_scatter_${speed}_3_after`);
      out[`scatterAt${speed}`] = { wentUpWithTheCarsNoseThisFarFromTheFlocksMiddle: +nose.toFixed(1), ...round(animals.stats), hens: hensOf(yard).map((h) => h.doing).join(' ') };
      g.view(null);
    }
  } else out.hens = 'no clear way to a yard';
}

// ---- Traffic: an ox cart and a pack horse on the pass road, the car coming up behind and going by.
if (only.includes('traffic')) {
  const traffic = animals.list().filter((a) => a.kind === 'oxcart' || a.kind === 'packhorse');
  out.traffic = traffic.map((t) => `${t.kind} on road ${t.route} at ${t.s} m going ${t.dir > 0 ? 'up' : 'down'} the list`);
  const road = animals.routes()[0];
  const cart = traffic.findIndex((t) => t.kind === 'oxcart' && t.route === 0);
  const horse = traffic.findIndex((t) => t.kind === 'packhorse' && t.route === 0);
  // (A straight stretch of the road down from the pass, in the town's valley; on a real pass, a third of the way down.)
  const s0 = world.pass ? road.from + (road.to - road.from) * 0.3 : road.from + (road.to - road.from) * 0.55;
  const pts = world.plan.roads[0].points;
  const along = (s) => {
    // The road's own line at so many metres along it.
    let left = s;
    for (let i = 0; i + 1 < pts.length; i++) {
      const long = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
      if (left <= long) return { x: pts[i].x + ((pts[i + 1].x - pts[i].x) * left) / long, z: pts[i].z + ((pts[i + 1].z - pts[i].z) * left) / long, dx: (pts[i + 1].x - pts[i].x) / long, dz: (pts[i + 1].z - pts[i].z) / long };
      left -= long;
    }
    return null;
  };
  for (const [which, name, speed] of [[cart, 'cart', 12], [horse, 'horse', 8]]) {
    if (which < 0) continue;
    // (Whatever else is on this stretch is put further up the road, so that one is seen alone.)
    traffic.forEach((t, i) => {
      if (i !== which && t.route === 0) animals.put(i, Math.abs(t.s - s0) < 130 || i === cart || i === horse ? s0 + 180 + 40 * i : t.s, t.dir);
    });
    // It goes down the list (toward the town); the car comes the same way from behind it.
    const at = animals.put(which, s0, -1);
    const back = along(s0 + 62);
    const here = along(s0);
    g.place(back.x, back.z, heading(-back.dx, -back.dz));
    frames(0.5);
    animals.reset();
    const me = () => animals.list()[which];
    const said = [`${name} at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}, ${me().off} m left of the road's middle`];
    // The car is steered along the road's middle by its line.
    const drove = (seconds, until) => {
      for (let i = 0; i < Math.round(seconds * 60) && !until?.(); i++) {
        let best = 0;
        let near = Infinity;
        for (let s = s0 + 70; s > s0 - 60; s -= 2) {
          const p = along(s);
          const d = Math.hypot(p.x - drive.x, p.z - drive.z);
          if (d < near) [near, best] = [d, s];
        }
        const to = along(best - 9);
        const turn = Math.atan2(Math.sin(Math.atan2(-(to.x - drive.x), -(to.z - drive.z)) - drive.heading), Math.cos(Math.atan2(-(to.x - drive.x), -(to.z - drive.z)) - drive.heading));
        keys(turn > 0.03 ? 'KeyA' : turn < -0.03 ? 'KeyD' : '');
        drive.speed = speed;
        g.step(1 / 60, false);
      }
      keys('');
    };
    const gap = () => Math.hypot(drive.x - me().x, drive.z - me().z);
    drove(6, () => me().doing !== 'walk');
    said.push(`began to pull in with the car ${gap().toFixed(0)} m behind it`);
    drove(8, () => gap() < 17);
    await shot(`${tag}_4_${name}_1_from_car`);
    const m = me();
    g.view([m.x + here.dz * 9 * Math.sign(m.off || 1) * -1 - here.dx * 3, world.ground(m.x, m.z) + 1.9, m.z - here.dx * 9 * Math.sign(m.off || 1) * -1 - here.dz * 3, m.x, world.ground(m.x, m.z) + 0.9, m.z]);
    drove(4, () => gap() < 7.5);
    await shot(`${tag}_4_${name}_2_side`);
    said.push(`${me().doing}, ${me().off} m left of the middle, as the car went by`);
    drove(3, () => gap() > 14 && (drive.x - m.x) * -here.dx + (drive.z - m.z) * -here.dz > 0);
    g.view(null);
    frames(5);
    said.push(`then ${me().doing}`);
    out[name] = { said, ...round(animals.stats) };
  }
}

// ---- The dog: the car goes down the main street past its door.
if (only.includes('dog')) {
  const dogs = animals.list().filter((a) => a.kind === 'dog');
  out.dogs = dogs.map((d) => `at ${d.x}, ${d.z}`);
  if (dogs.length) {
    const d0 = dogs[0];
    const at = () => animals.list().find((a) => a.kind === 'dog' && Math.abs(a.x - d0.x) < 3 && Math.abs(a.z - d0.z) < 50);
    g.place(-Math.sign(d0.x) * 0.6, d0.z + 44, 0);
    on(9, 0.4);
    animals.reset();
    g.view([d0.x - Math.sign(d0.x) * 2.6, 1.3, d0.z - 5.5, d0.x, 0.5, d0.z + 1]);
    await shot(`${tag}_5_dog_1_sits`);
    on(9, 8, () => at().doing === 'chase');
    on(9, 0.7);
    const m = at();
    g.view([-Math.sign(d0.x) * 3.2, 1.5, m.z - 9, m.x, 0.6, m.z]);
    await shot(`${tag}_5_dog_2_runs`);
    g.view(null);
    on(9, 0.5);
    await shot(`${tag}_5_dog_3_from_car`);
    let ahead = -Infinity;
    on(9, 8, () => {
      const now = at();
      if (now.doing === 'chase' && Math.abs(now.z - d0.z) > 0.05) ahead = Math.max(ahead, drive.z - now.z);
      return now.doing === 'watch';
    });
    out.dog = { ran: +Math.abs(at().z - d0.z).toFixed(1), thenWas: at().doing, furthestAheadOfTheCarsMiddle: +ahead.toFixed(2), ...round(animals.stats) };
    frames(1);
  }
}

// ---- A minute of weaving, with everything counted.
if (only.includes('minute')) {
  if (!world.pass) {
    // Up and down the main street on the keys, as the people's run does it.
    animals.reset();
    g.place(0, 90, 0);
    let northward = 1;
    for (let i = 0; i < 60 * 60; i++) {
      if (northward > 0 && drive.z < -116) northward = -1;
      else if (northward < 0 && drive.z > 88) northward = 1;
      const want = Math.sin(i / 60 / 5 * Math.PI * 2) * 2.6;
      const turn = Math.atan2(Math.sin(Math.atan2(-(want - drive.x), 10 * northward) - drive.heading), Math.cos(Math.atan2(-(want - drive.x), 10 * northward) - drive.heading));
      keys(`KeyW${turn > 0.025 ? '+KeyA' : turn < -0.025 ? '+KeyD' : ''}`);
      if (Math.abs(drive.speed) > 18) drive.speed = 18 * Math.sign(drive.speed);
      g.step(1 / 60, false);
    }
    keys('');
    out.minuteInTheStreet = round(animals.stats);
  }
  // Down the road from the pass at 18 m/s: the car is carried along the road's own line, swinging 1.7 m to each side of
  // its middle every four seconds, which no key could hold it to at that speed.
  const pts = world.plan.roads[0].points;
  const line = [];
  for (let i = pts.length - 1; i > 0; i--) {
    const [a, b] = [pts[i], pts[i - 1]];
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    for (let d = 0; d < long; d += 0.3) line.push([a.x + ((b.x - a.x) * d) / long, a.z + ((b.z - a.z) * d) / long]);
  }
  const lim = world.plan.limits;
  const first = line.findIndex(([x, z]) => x > lim.minX + 30 && x < lim.maxX - 30 && z > lim.minZ + 30 && z < lim.maxZ - 30);
  animals.reset();
  let carried = 0;
  for (let i = 0; i < 60 * 60; i++) {
    const k = first + i;
    if (k + 12 >= line.length) break;
    const [x, z] = line[k];
    const [nx, nz] = line[k + 8];
    const long = Math.hypot(nx - x, nz - z) || 1;
    const swing = Math.sin((i / 60 / 4) * Math.PI * 2) * 1.7;
    const lean = Math.cos((i / 60 / 4) * Math.PI * 2) * 1.7 * ((Math.PI * 2) / 4) / 18;
    const [tx, tz] = [(nx - x) / long, (nz - z) / long];
    drive.place(x + tz * swing, z - tx * swing, Math.atan2(-tx, -tz) - lean);
    g.step(1 / 60, false);
    carried = i;
  }
  out.minuteDownThePass = { seconds: +(carried / 60).toFixed(0), metres: +(carried * 0.3).toFixed(0), ...round(animals.stats) };
}
return out;
