// The garage's floor plan, proved (docs/garage.md, "The room as a plan"): every thing in every place it may go.
//   npm run play -- "?garage&fresh&purse&quality=low&blind" size=667x411 $(for i in 1 2 3 4 5 6; do echo run=scripts/runs/garage_plan.js screen=plan_$i; done)
// The first step only reckons, and stops with an error if a thing stands in another, in something painted, in a way that
// is kept clear, or off its shelf or its piece of wall; or if one hides too much of another from the eye. The rest are
// pictures of the furnished room and of its corners.
const { DECOR, fits } = await import('/src/garage/goods.ts');
const { SOLIDS } = await import('/src/garage/solid.ts');
const { SPOTS, SPOT_NAMES, PLAN, CLEAR, RING, ROOM, RACK } = await import('/src/garage/place.ts');
const settle = () => {
  for (let i = 0; i < 130; i++) g.step(1 / 60, false);
  g.step(1 / 60);
};
const reckon = () => {
  const wrong = [];
  const all = [];
  for (const spot of SPOT_NAMES) {
    if (spot === 'door' || spot === 'table') continue;
    for (const decor of DECOR) {
      const v = fits(decor, spot) && g.home.volume(decor, spot);
      if (v) all.push({ spot, name: decor.name, kind: SPOTS[spot].kind, v });
    }
  }
  const E = 0.012;
  const meet = (a, b) => a.left < b.right - E && b.left < a.right - E && a.far < b.near - E && b.far < a.near - E;
  for (const { spot, name, kind, v } of all) {
    const says = (what) => wrong.push(`${name} at ${spot}: ${what}`);
    // (What hangs from a hook may lean on the wall.)
    if (v.left < ROOM.left - (kind === 'hook' ? 0.06 : E) || v.right > ROOM.right + E || v.far < ROOM.far - E) says('goes through a wall');
    if (kind === 'floor') {
      for (const [what, [left, right, far, near, high]] of Object.entries(PLAN)) if (v.low < high - E && meet(v, { left, right, far, near })) says(`stands in the ${what}`);
      if (spot !== 'mats') for (const [what, [left, right, far, near]] of Object.entries(CLEAR)) if (meet(v, { left, right, far, near })) says(`stands in the way of ${what}`);
      const [x, z] = [Math.min(v.right, Math.max(v.left, RING.x)), Math.min(v.near, Math.max(v.far, RING.z))];
      if (Math.hypot(x - RING.x, z - RING.z) < RING.radius) says("stands in the car's ring");
      if (spot === 'mats' && (v.right > PLAN.mats[1] || v.near > PLAN.mats[3])) says('stands over the edge of the mats');
      if (spot === 'window' && v.high > 1.36) says('stands before the window');
    }
    if (spot.startsWith('shelf') && (v.right - v.left > 0.74 || v.near - v.far > RACK.deep + 0.02 || v.high > 2.3)) says('is too large for the rack');
    if (kind === 'poster') {
      const [low, high] = v.low > 2.2 ? [2.36, 3.45] : [1.5, 2.36];
      if (v.low < low || v.high > high) says(`is not on its piece of wall (${v.low.toFixed(2)} to ${v.high.toFixed(2)})`);
    }
  }
  // Two at once: not in the same air, and neither hidden by the other for more than a third.
  const eye = SPOTS.table.at.clone().set(0, 2.25, 0);
  // (A box shows its depth; any other thing is seen as its drawing is, flat.)
  const seen = ({ name, v: full }) => {
    const v = SOLIDS[name] ? full : { ...full, far: full.near };
    const at = [v.left, v.right].flatMap((x) => [v.low, v.high].flatMap((y) => [v.far, v.near].map((z) => g.home.onPicture(eye.clone().set(x, y, z)))));
    return { u0: Math.min(...at.map((p) => p.u)), u1: Math.max(...at.map((p) => p.u)), v0: Math.min(...at.map((p) => p.v)), v1: Math.max(...at.map((p) => p.v)) };
  };
  let worst = [0, ''];
  for (const a of all) {
    for (const b of all) {
      if (a.spot >= b.spot || a.name === b.name) continue;
      if (meet(a.v, b.v) && a.v.low < b.v.high - E && b.v.low < a.v.high - E) wrong.push(`${a.name} at ${a.spot} and ${b.name} at ${b.spot} stand in each other`);
      const [p, q] = [seen(a), seen(b)];
      const both = Math.max(0, Math.min(p.u1, q.u1) - Math.max(p.u0, q.u0)) * Math.max(0, Math.min(p.v1, q.v1) - Math.max(p.v0, q.v0));
      const back = a.v.near < b.v.near ? p : q;
      const much = both / ((back.u1 - back.u0) * (back.v1 - back.v0));
      if (much > worst[0]) worst = [much, `${a.name} at ${a.spot} and ${b.name} at ${b.spot}`];
      if (much > 0.34) wrong.push(`${a.name} at ${a.spot} and ${b.name} at ${b.spot}: one hides ${Math.round(much * 100)}% of the other`);
    }
  }
  if (wrong.length) throw new Error(`the plan does not hold:\n${wrong.join('\n')}`);
  return { 'things in places': all.length, 'most that one hides of another': `${Math.round(worst[0] * 100)}%: ${worst[1]}` };
};
const furnish = async (list, look) => {
  await g.act('empty', '');
  await g.act('open', 'room');
  for (const [spot, name] of Object.entries(list)) (await g.act('spot', spot), await g.act('decor', name));
  if (look) await g.act('spot', look);
  else (await g.act('back'), await g.act('back'));
  settle();
};
const FULL = { niche: 'vending', window: 'sofa', by_mats: 'stove', mats: 'armour', cushion: 'cat', shelf_a: 'radio', shelf_c: 'lucky_cat', shelf_b: 'farmhouse', bench: 'clock', poster: 'poster', poster_b: 'sea_poster', sign_desk: 'hare_neon', over_rack: 'pass_neon', hook_b: 'bell', beam_far: 'lanterns', high_left: 'hare_poster', high_right: 'rain_poster' };
const OTHER = { niche: 'arcade', window: 'fridge', by_mats: 'pine', mats: 'guitar', cushion: 'wisher', shelf_a: 'telly', shelf_c: 'goldfish', shelf_b: 'fox', bench: 'radio', beam_far: 'cranes' };
const steps = [
  async () => (await furnish(FULL), reckon()),
  async () => furnish(OTHER),
  async () => furnish(FULL, 'window'),
  async () => furnish(FULL, 'by_mats'),
  async () => furnish(OTHER, 'niche'),
  async () => furnish(FULL, 'hook_b'),
];
window.__at = (window.__at ?? -1) + 1;
return steps[window.__at]();
