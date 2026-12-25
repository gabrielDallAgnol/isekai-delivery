// npm run play -- "?town&blind&people=0" run=scripts/runs/unmoved.js   A fingerprint of everything in the town that other parts stand by: every building's name, place, box, front and door; the first 700 of the circles the car is kept out of; the roads; the walkways' sides, fronts and terraces; the trees; the square's spots. Run it before and after a change to the town: if a line differs, something that was there has moved. (A building's height is left out on purpose: a roof may change.)
const { plan } = g.world;
const round = (v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
const hash = (thing) => {
  const text = JSON.stringify(thing, (key, v) => round(v));
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return `${h.toString(16).padStart(8, '0')} (${text.length} letters)`;
};
const prints = plan.footprints.map((f) => [f.name, f.x, f.z, f.halfW, f.halfD, f.angle]);
const fronts = plan.footprints.map((f) => (f.front ? [f.front.w, f.front.d, f.front.h, f.front.forward, f.front.bays.map((b) => [b.kind, b.x, b.width]), f.front.leanTo ? [f.front.leanTo.line, f.front.leanTo.posts, f.front.leanTo.reach, f.front.leanTo.edge] : null] : null));
const walks = plan.walks;
const asked = new URLSearchParams(location.search);
const many = Number(asked.get('first')) || 700;
// (`&list` gives every circle and every building's box as well, to lay one run's beside another's.)
if (asked.has('list')) return { posts: plan.posts.map((p) => [round(p.x), round(p.z), round(p.radius)]), prints: prints.map((p) => p.map(round)) };
return {
  seed: g.world.seed,
  buildings: plan.footprints.length,
  circles: plan.posts.length,
  'footprints (names and places)': hash(prints),
  'fronts (walls, bays, doors, lean-to posts)': hash(fronts),
  [`posts (first ${many} circles)`]: hash(plan.posts.slice(0, many).map((p) => [p.x, p.z, p.radius])),
  roads: hash(plan.roads),
  'walkway sides': walks ? hash(walks.sides) : 'none',
  'walkway fronts and terraces': walks ? hash([walks.fronts.map((f) => [f.print.name, f.side, f.t, f.half, f.wall, f.x, f.z, f.out, f.door]), walks.terraces, walks.square]) : 'none',
  trees: hash(plan.trees.map((t) => [t.kind, t.x, t.z, t.y, t.scale, t.turn])),
  'trees (how many)': plan.trees.length,
  spots: hash(plan.spots ?? null),
  yards: hash(plan.yards),
  start: hash(plan.start),
};
