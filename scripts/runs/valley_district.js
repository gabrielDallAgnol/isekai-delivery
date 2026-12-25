// PLAY_PORT=5311 npm run play -- "?valley&quality=low&district=harbour" size=844x390 run=scripts/runs/valley_district.js   One district and what stands in it, looked over within a minute: whether anything solid stands nearer to a road's middle than it may, hangs over the ground or is sunk in it, stands in a wall, in water, in a tree or in another thing, or outside the district; whether any of it would come too late at 60 m/s; and for each road the heaviest frame, with the district's things and without. The last line says what is not as it should be.
// More switches: &road=Quay for the roads with that in their name; &every=40 to look at every so many metres of each road (else at the places where most stands, as many as there is time for); &seconds=40 for how long it may look; &part=things, &part=late or &part=draw for one of the three parts. &shots takes pictures from the car's camera as well, at six places spread over the district's roads (&shots=12 for more), or at places of your own: &places=960,-950,0;700,-700,90 (metres east, metres south, degrees to the left of north): scratch/shots/harbour_1.jpg and on. With &shots nothing else is done, unless &part names it.
// How a district is dressed: docs/valley-districts.md. The limits and what is asked are in src/valley/dressStreetRows.ts and dressing.ts.
g.manual = true;
const { DISTRICTS, districtsOf } = await import('/src/valley/districts/index.ts');
const { farFrom, OVER_THE_EDGE } = await import('/src/valley/districts/district.ts');
const { itemsOf, middleOf } = await import('/src/valley/districts/items.ts');
const { innerOf, innerInTheOpen } = await import('/src/valley/dressStreetRows.ts');
const { lotsOf } = await import('/src/valley/housesPlan.ts');
const { landmarkSites } = await import('/src/valley/landmarksSites.ts');
const { DressKit, sheetsOf } = await import('/src/valley/dressKit.ts');
const { valleyKit } = await import('/src/valley/wallKit.ts');
const { WoodsPlan, SQUARE } = await import('/src/valley/woodsPlan.ts');
const { wetAt } = await import('/src/valley/water.ts');
const { atOnce } = await import('/src/steps.ts');

const asked = new URLSearchParams(location.search);
const name = asked.get('district') ?? 'stretch';
const district = DISTRICTS.find((each) => each.name === name);
if (!district) return `There is no district called "${name}". There are: ${DISTRICTS.map((each) => each.name).join(', ')}.`;
const one = asked.get('part');
const shots = asked.has('shots') || asked.has('places');
const doing = (part) => (one ? one === part : !shots);
const { land, drive } = g;
const dress = g.part('dress');
const lots = lotsOf(land);
const whose = districtsOf(land);
const mine = DISTRICTS.indexOf(district);
const round = (value, places = 1) => +value.toFixed(places);
const told = { district: name };
const wrong = [];
/** Say so at the end if this is not as it should be. */
const ought = (right, what) => right || wrong.push(what);
const isIn = (x, z) => farFrom(district.ground, x, z) === 0;

// ---- Its roads: the runs of each that lie in it, a place every metre or so, [x, z, heading, metres along the road].
const roads = [];
for (const road of land.roads) {
  if (!road.name.includes(asked.get('road') ?? '')) continue;
  const places = [];
  let far = 0;
  for (let i = 0; i + 1 < road.x.length; i++) {
    const [dx, dz] = [road.x[i + 1] - road.x[i], road.z[i + 1] - road.z[i]];
    const long = Math.hypot(dx, dz);
    if (long && isIn(road.x[i], road.z[i]) && whose(road.x[i], road.z[i]) === mine) places.push([road.x[i], road.z[i], Math.atan2(-dx, -dz), far]);
    far += long;
  }
  if (places.length > 3) roads.push({ road, places });
}

// ---- What there is in it, and in the others round it: worked out as the game does.
const itemsIn = (n) => atOnce(itemsOf(DISTRICTS[n], { land, lots, own: lots.filter((lot) => whose(...middleOf(lot)) === n), light: true }));
const items = itemsIn(mine);
told['things in it'] = { items: items.length, 'triangles, all together': Math.round(items.reduce((sum, item) => sum + item.weighs, 0)) };

// ---- 1. Where each thing stands.
if (doing('things')) {
  const maker = new DressKit(await valleyKit('/', { due: false, rest: async () => {}, fresh() {} }), atOnce(sheetsOf(await valleyKit('/', { due: false, rest: async () => {}, fresh() {} }), true)), { from: 90, to: 112 });
  /** Build one by itself: its circles, and for each thing the height it was stood at. */
  const built = (item, which) => {
    const solid = [];
    maker.clear();
    maker.foot = land.height(item.x, item.z);
    const from = maker.laid;
    item.build(maker, solid);
    const things = [...maker.things.all];
    const rings = new Map(solid.map((ring) => [ring, null]));
    for (const thing of things) for (const ring of thing.rings) rings.set(ring, thing);
    const circles = [...rings].filter(([, thing]) => !thing?.slight).map(([ring, thing]) => ({ x: ring.x, z: ring.z, radius: ring.radius, breaks: !!thing, item, which }));
    const what = things.map((thing) => thing.parts[0]?.kind).join(', ') || 'something that does not break';
    return { item, which, what, things, circles, room: maker.laid > from ? maker.roomFrom(from) : null, weighs: maker.laid };
  };
  const all = items.map((item) => built(item, mine));
  const theirs = DISTRICTS.flatMap((_, n) => (n === mine ? [] : itemsIn(n).filter((item) => farFrom(district.ground, item.x, item.z) < 2 * OVER_THE_EDGE).map((item) => built(item, n))));
  const found = {};
  const seen = new Set();
  const say = (kind, { item, what }, more, at = item) => {
    const place = `${Math.round(at.x)}, ${Math.round(at.z)}: ${what.length > 60 ? `${what.slice(0, 60)}...` : what}, ${more}`;
    if (seen.has(kind + place)) return;
    seen.add(kind + place);
    (found[kind] ??= []).push(place);
  };
  /** How high the ground is that a thing may stand on: the land, or the water. */
  const floor = (x, z) => {
    const y = land.height(x, z);
    return y + wetAt(land, x, z, y);
  };
  const sites = landmarkSites(land);
  const onSight = (x, z) => sites.some((s) => {
    const [c, n, dx, dz] = [Math.cos(s.turn), Math.sin(s.turn), x - s.x, z - s.z];
    return Math.abs(dx * c - dz * n) < s.halfW && Math.abs(dx * n + dz * c) < s.halfD;
  });
  /** How deep a place is in a house, metres: less than 0 outside it. */
  const inHouse = (lot, x, z) => {
    let out = -Infinity;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) & 3;
      const [ex, ez] = [lot.x[j] - lot.x[i], lot.z[j] - lot.z[i]];
      out = Math.max(out, (ex * (z - lot.z[i]) - ez * (x - lot.x[i])) / (Math.hypot(ex, ez) || 1));
    }
    return -out;
  };
  const HUNG = new Set(['curtain', 'lantern', 'sign', 'parasol']);
  const BOX = 16;
  const boxed = (list, reachOf) => {
    const boxes = new Map();
    for (const each of list) {
      const [x0, x1, z0, z1] = reachOf(each);
      for (let i = Math.floor(x0 / BOX); i <= Math.floor(x1 / BOX); i++) for (let j = Math.floor(z0 / BOX); j <= Math.floor(z1 / BOX); j++) (boxes.get(i * 8192 + j) ?? boxes.set(i * 8192 + j, []).get(i * 8192 + j)).push(each);
    }
    return (x, z) => boxes.get(Math.floor(x / BOX) * 8192 + Math.floor(z / BOX)) ?? [];
  };
  const housesAt = boxed(lots, (lot) => [Math.min(...lot.x) - 1, Math.max(...lot.x) + 1, Math.min(...lot.z) - 1, Math.max(...lot.z) + 1]);
  const circlesAt = boxed([...all, ...theirs].flatMap((each) => each.circles.map((circle) => Object.assign(circle, { of: each }))), (c) => [c.x - c.radius, c.x + c.radius, c.z - c.radius, c.z + c.radius]);

  for (const each of all) {
    const { item, things, circles, weighs } = each;
    if (farFrom(district.ground, item.x, item.z) > OVER_THE_EDGE) say('outside the district', each, `${Math.round(farFrom(district.ground, item.x, item.z))} m from its ground`);
    // (What it says it weighs is what the work is shared out by.)
    if (weighs > 0 && item.weighs > 0 && !Number.isFinite(item.weighs)) say('weighs nothing that can be reckoned with', each, `${item.weighs}`);
    for (const c of circles) {
      // How near the middle of any road it comes.
      const past = new Set();
      for (let k = 0; k < 3; k++) {
        const at = land.roadAt(c.x, c.z, 20, (road) => !past.has(road));
        if (!at) break;
        past.add(at.road);
        const { road } = at;
        if (road.on[at.i] === 1) continue;
        // (In the open a road that is not wide has nothing within its edges. At a house's door it is a street, whatever the map calls it.)
        const between = (road.city && !(road.today && c.z > 140)) || [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].some(([ox, oz]) => housesAt(c.x + ox, c.z + oz).some((lot) => inHouse(lot, c.x, c.z) > -3));
        const least = road.kind === 'cut' ? road.width / 2 : between ? innerOf(road.width) : innerInTheOpen(road.width);
        const near = at.far - c.radius;
        if (near >= least - 0.05) continue;
        if (!item.inTheWay) say("too near a road's middle", each, `${round(near)} m from the middle of ${road.name}, ${round(least)} allowed`, c);
        // (And what is meant to be in the way has to leave a way past it. A piece is as broad as all its circles together.)
        else {
          const sides = circles.map((other) => {
            const off = (other.x - at.road.x[at.i]) * -at.dz + (other.z - at.road.z[at.i]) * at.dx;
            return [off - other.radius, off + other.radius];
          });
          const left = Math.max(road.width / 2 - Math.max(...sides.map((s) => s[1])), road.width / 2 + Math.min(...sides.map((s) => s[0])));
          if (left < 3.2) say('leaves no way past it', each, `${round(left)} m beside it on ${road.name}`);
        }
      }
      for (const lot of housesAt(c.x, c.z)) if (inHouse(lot, c.x, c.z) > 0.35) say('in a wall', each, `${round(inHouse(lot, c.x, c.z))} m inside a house's walls`, c);
      for (const other of circlesAt(c.x, c.z)) {
        if (other.of === each || (other.which === each.which && items.indexOf(other.item) < items.indexOf(item))) continue;
        const into = c.radius + other.radius - Math.hypot(c.x - other.x, c.z - other.z);
        // (Circles are rounder than things: goods that lie close touch a little.)
        if (into > Math.max(0.3, 0.6 * Math.min(c.radius, other.radius))) say('in another thing', each, `${round(into)} m into ${other.of.what.slice(0, 40)}${other.which === each.which ? '' : ` of ${DISTRICTS[other.which].name}`}`, c);
      }
    }
    for (const thing of things) {
      if (thing.low || thing.of || !thing.parts.length) continue;
      const [x, z] = [thing.x, thing.z];
      if (onSight(x, z)) continue;
      // (A parasol is known by its head, and what hangs hangs.)
      const y = Math.min(...thing.parts.filter(({ kind }) => !HUNG.has(kind)).map((part) => part.at.elements[13]));
      if (!Number.isFinite(y)) continue;
      const over = y - floor(x, z);
      if (thing.rings.length && Math.abs(over) > 0.25) say(over > 0 ? 'hangs over the ground' : 'sunk in the ground', { item, what: thing.parts[0].kind }, `${round(Math.abs(over), 2)} m`, thing);
      if (wetAt(land, x, z, y) > 0.25) say('in the water', { item, what: thing.parts[0].kind }, `${round(wetAt(land, x, z, y), 2)} m deep`, thing);
    }
    // (What does not break says nothing about itself: the lowest of its corners must not be over the ground, nor the highest under it.)
    if (!things.length && circles.length && each.room && !onSight(item.x, item.z)) {
      const floors = circles.map((c) => floor(c.x, c.z));
      if (each.room.min.y > Math.max(...floors) + 0.25) say('hangs over the ground', each, `${round(each.room.min.y - Math.max(...floors), 2)} m`);
      if (each.room.max.y < Math.min(...floors)) say('sunk in the ground', each, 'all of it');
    }
  }
  // Trees and rocks, as they will be planted: only where something of the district's own file stands, which is beside a road in the open or on a landmark.
  const plan = atOnce(WoodsPlan.made(land, 1, (x, z, room) => housesAt(x, z).some((lot) => inHouse(lot, x, z) > -room), DISTRICTS.flatMap(({ clearings }) => clearings ?? [])));
  const squares = new Set(all.filter((each) => each.circles.length).map(({ item }) => Math.floor((item.x - land.x0) / SQUARE) * 64 + Math.floor((item.z - land.z0) / SQUARE)));
  for (const key of squares)
    for (const post of atOnce(plan.fill(key >> 6, key & 63)).posts)
      for (const c of circlesAt(post.x, post.z)) {
        const into = c.radius + post.radius - Math.hypot(c.x - post.x, c.z - post.z);
        if (c.which === mine && into > 0.1) say('in a tree or a rock', c.of, `${round(into)} m into it`, c);
      }
  told['1 where things stand'] = { 'circles a car can run into': all.reduce((sum, each) => sum + each.circles.length, 0), 'meant to stand in the way': items.filter((item) => item.inTheWay).length, ...Object.fromEntries(Object.entries(found).map(([kind, those]) => [`${kind}: ${those.length}`, those.slice(0, 12)])) };
  for (const [kind, those] of Object.entries(found)) ought(false, `${those.length} ${kind}`);
}

// ---- 2. Whether it is there in time: the dressing alone, taken along the district's roads at 60 m/s with a third of the time a phone's frame has for building.
if (doing('late')) {
  const until = performance.now() + 9000;
  const camera = g.chase.camera.clone();
  const eye = { x: 0, y: 0, z: 0, dx: 0, dz: 0, camera, speed: 60 };
  const tally = { metres: 0, frames: 0, late: 0, near: 0, longest: 0 };
  const lateAt = new Set();
  // (The longest first, both ways in turn: what there is no time for is left out, and is said.)
  for (const { road, places } of [...roads].sort((a, b) => b.places.length - a.places.length)) {
    if (performance.now() > until) break;
    let [fresh, last] = [true, -1];
    for (let k = 0; k + 1 < places.length; k++) {
      const [[x, z, heading, from], [nx, nz, , to]] = [places[k], places[k + 1]];
      // (A road may leave the district and come back into it.)
      if (to - from > 20) {
        fresh = true;
        continue;
      }
      for (let s = Math.max(from, last < 0 ? from : last + 1); s < to; s += 1) {
        last = s;
        const t = (s - from) / (to - from || 1);
        Object.assign(eye, { x: x + (nx - x) * t, z: z + (nz - z) * t, dx: -Math.sin(heading), dz: -Math.cos(heading) });
        eye.y = land.height(eye.x, eye.z) + 2.5;
        camera.position.set(eye.x, eye.y, eye.z);
        camera.rotation.set(0, heading, 0);
        camera.updateMatrixWorld(true);
        const began = performance.now();
        dress.update(eye, 1 / 60, fresh ? Infinity : 1);
        if (!fresh) tally.longest = Math.max(tally.longest, performance.now() - began);
        fresh = false;
        tally.frames++;
        if (tally.frames % 6) continue;
        const { waiting, nearest } = dress.counts();
        if (waiting) tally.late++;
        if (nearest >= 0 && nearest < 60) tally.near++, lateAt.add(`${road.name} ${Math.round(eye.x)}, ${Math.round(eye.z)}`);
      }
    }
  }
  told['2 in time at 60 m/s'] = { 'metres driven': tally.frames, 'of': Math.round(roads.reduce((sum, { places }) => sum + places.length * 5.9, 0)), 'frames in a hundred with a piece missing that could have been seen': round((tally.late * 600) / tally.frames), 'and one nearer than 60 m ahead': tally.near, at: [...lateAt].slice(0, 6), 'longest frame, ms': round(tally.longest) };
  ought(!tally.near, `a piece was missing nearer than 60 m ahead in ${tally.near} looks`);
}

// ---- 3. What is drawn on each road, with the district's things and without.
const put = ([x, z, heading]) => g.place(x, z, (heading * 180) / Math.PI);
if (doing('draw')) {
  // (Nobody looks at these, so nothing is painted: calls and triangles are counted before they reach the graphics chip.)
  const gl = g.renderer.getContext();
  const was = {};
  for (const draw of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) (was[draw] = gl[draw]), (gl[draw] = () => {});
  const until = performance.now() + 1000 * (asked.get('seconds') ?? 25);
  /** About how much of the district's things is seen from a place. */
  const seen = ([x, z, heading]) => {
    let sum = 0;
    for (const item of items) {
      const [dx, dz] = [item.x - x, item.z - z];
      const far = Math.hypot(dx, dz);
      if (far < 112 && -dx * Math.sin(heading) - dz * Math.cos(heading) > far * 0.72) sum += item.weighs;
    }
    return sum;
  };
  const every = +asked.get('every');
  const queues = roads.map(({ road, places }) => {
    const both = places.flatMap(([x, z, heading, far]) => [[x, z, heading, far], [x, z, heading + Math.PI, far]]);
    const step = Math.max(1, Math.round((every || 24) / 5.9));
    const some = both.filter((_, k) => (k >> 1) % step === 0);
    // (Where most stands first, and then what is furthest from any place looked at already.)
    const heavy = every ? some : some.map((place) => [seen(place), place]).sort((a, b) => b[0] - a[0]).map(([, place]) => place);
    return { road, left: heavy, most: null, looks: 0 };
  });
  let going = true;
  while (going && performance.now() < until) {
    going = false;
    for (const queue of queues) {
      if (!queue.left.length || performance.now() > until) continue;
      going = true;
      const place = queue.left.shift();
      queue.left = every ? queue.left : queue.left.filter(([x, z, heading]) => Math.hypot(x - place[0], z - place[1]) > 60 || Math.cos(heading - place[2]) < 0.5);
      put(place);
      g.step(1 / 60, false);
      g.step(0);
      const full = g.state();
      dress.object.visible = false;
      g.step(0);
      const bare = g.state();
      dress.object.visible = true;
      queue.looks++;
      const most = (queue.most ??= { triangles: 0, calls: 0, bareTriangles: 0, bareCalls: 0 });
      if (full.triangles > most.triangles) Object.assign(most, { triangles: full.triangles, bareTriangles: bare.triangles, at: place.slice(0, 2).map(Math.round).join(', ') });
      if (full.calls > most.calls) Object.assign(most, { calls: full.calls, bareCalls: bare.calls });
    }
  }
  Object.assign(gl, was);
  const lines = queues.filter((queue) => queue.most).sort((a, b) => b.most.triangles - a.most.triangles);
  told['3 the heaviest frame on each road: triangles, calls (without its things), where, of so many looks'] = Object.fromEntries(lines.map(({ road, most, looks }) => [road.name, `${most.triangles.toLocaleString('en')}, ${most.calls} (${most.bareTriangles.toLocaleString('en')}, ${most.bareCalls}) at ${most.at}, ${looks}`]));
  const missed = queues.filter((queue) => !queue.most).map(({ road }) => road.name);
  if (missed.length) told['roads there was no time for (&road= or &seconds=)'] = missed;
  for (const { road, most } of lines) {
    ought(most.triangles <= 700_000, `${road.name} draws ${most.triangles} triangles in a frame`);
    ought(most.calls <= 350, `${road.name} takes ${most.calls} calls`);
  }
}

// ---- Pictures.
if (shots) {
  const own = asked.get('places')?.split(';').map((place) => place.split(',').map(Number));
  let places = own?.map(([x, z, turn = 0]) => [x, z, (turn * Math.PI) / 180]);
  if (!places) {
    // Spread over all of its roads, as if they were one.
    const row = roads.flatMap((each) => each.places);
    const many = +asked.get('shots') || 6;
    places = Array.from({ length: many }, (_, k) => row[Math.floor(((k + 0.5) / many) * row.length)]);
  }
  told.pictures = [];
  for (const [k, place] of places.entries()) {
    put(place);
    g.step(1 / 60, false);
    g.step(1 / 60);
    await shot(`${name}_${k + 1}`);
    const at = land.roadAt(place[0], place[1]);
    told.pictures.push(`${name}_${k + 1}: ${at?.road.name ?? 'open country'}, ${Math.round(place[0])}, ${Math.round(place[1])}, ${Math.round((place[2] * 180) / Math.PI)}`);
  }
}
told['not as it should be'] = wrong.length ? wrong : 'nothing';
return told;
