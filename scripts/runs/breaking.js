// npm run play -- "?town&proving&hour=day" run=scripts/runs/breaking.js   Things break, proved and pictured. In the yard of things to break (`&proving`): the car is driven through set things by the lab's own keys and what happened is read back: a row of barrels at 6, 12 and 18 m/s, a tail swung along a shop's front, a stone lantern, a fence, a lean-to's posts, a shed, a nudge, a broken thing met again, a paper screen, the trouble rising and cooling, and what a frame costs before, during and after. Without `&proving` it is the town itself: a shop's lean-to on the main street brought down, from the chase camera and from the side, and what that frame costs ("&quality=low" for a phone's settings). Pictures in scratch/shots/break_*.jpg. "&numbers" in the switches takes no pictures. (docs/town.md, "Things break".)
g.names(false);
const drive = g.drive;
const asks = new URLSearchParams(location.search);
const pictures = !asks.has('numbers');
const deg = (radians) => (radians * 180) / Math.PI;
const round = (value, places = 1) => +value.toFixed(places);
const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code }));
let down = [];
/** Hold exactly these keys ('KeyW+KeyA', or '' for none). */
const keys = (held) => {
  const want = held ? held.split('+') : [];
  for (const code of down) if (!want.includes(code)) key(code, false);
  for (const code of want) if (!down.includes(code)) key(code, true);
  down = want;
};
/** Step for so many seconds without drawing, or until `until` says so; `each` is told after every frame. Returns the seconds taken. */
const frames = (seconds, until, each) => {
  const count = Math.round(seconds * 60);
  for (let i = 0; i < count; i++) {
    g.step(1 / 60, false);
    each?.();
    if (until?.()) return (i + 1) / 60;
  }
  return seconds;
};
/** Go at a held pace until `until` is so, and then let go. What is given back is how fast the car was going the frame after. */
const upTo = (pace, until, seconds = 3) => {
  frames(seconds, until, () => {
    if (!until()) drive.speed = pace;
  });
  return drive.speed;
};
/** What going along with no pedal down costs by itself, from this speed, in this many seconds: on open ground west of the yard. */
const coasting = (pace, seconds) => {
  g.place(-47, 30, 0);
  drive.speed = pace;
  frames(seconds);
  return pace - drive.speed;
};
const take = async (name, view = null) => {
  if (!pictures) return;
  g.view(view);
  await shot(`break_${name}`);
  g.view(null);
};
/** Which things are broken, by what they are, among those for which `where` says so. */
const brokenNow = (where = () => true) => {
  const what = {};
  for (const thing of g.breaking.things) {
    if (!thing.broken || !where(thing)) continue;
    const name = thing.parts[0].kind + (thing.parts.length > 1 ? ` (+${thing.parts.length - 1})` : '');
    what[name] = (what[name] ?? 0) + 1;
  }
  return what;
};
/** What a frame costs, as the lab counts it. */
const cost = () => {
  g.step(1 / 60);
  const { calls, triangles, pieces } = g.state();
  return { calls, triangles, pieces };
};
const said = {};

// ---------------------------------------------------------------------------------------------------------------
// The town itself: a shop's lean-to on the main street.
if (!g.proving) {
  // The shop on the west side of the main street nearest a spot south of the crossing, and the posts of its lean-to from the south.
  const posts = g.breaking.things.filter((thing) => thing.parts[0].kind === 'post' && thing.x < 0 && thing.x > -8);
  const nearest = posts.reduce((best, thing) => (Math.abs(thing.z - 20) < Math.abs(best.z - 20) ? thing : best));
  const lean = nearest.of;
  const row = posts.filter((thing) => thing.of === lean).sort((a, b) => b.z - a.z);
  const [first, last] = [row[0], row[row.length - 1]];
  const mid = (first.z + last.z) / 2;
  const side = [first.x + 7, 2.1, mid + 5, first.x - 1, 1.2, mid];
  // What a frame costs. First from the car in the middle of the main street, where every count in docs/town.md is
  // taken. Then from the car stood by the shop, three times from the same place: before, while the lean-to is
  // coming down (brought down by hand, so that the car has not moved), and once the pieces are tidied away.
  g.place(0, 8, 0);
  frames(0.4);
  said['a frame from the middle of the main street'] = cost();
  g.place(0, first.z + 9, 0);
  frames(0.4);
  said['a frame by the shop, before'] = cost();
  g.breaking.smash(lean);
  frames(0.3);
  said['a frame by the shop, with its lean-to coming down'] = cost();
  frames(4);
  said['a frame by the shop, with the wreckage lying'] = cost();
  frames(90, () => g.pieces.live() === 0);
  said['a frame by the shop, once the pieces are tidied away'] = cost();
  g.breaking.mend();
  g.trouble.calm();

  // Into the shop's front from the street, at a slant: toward its first post from three metres out.
  const from = { x: first.x + 3.4, z: first.z + 13 };
  g.place(from.x, from.z, deg(Math.atan2(from.x - (first.x + 0.5), from.z - first.z)));
  drive.speed = 13;
  keys('KeyW');
  frames(0.35);
  await take('town_1_before');
  await take('town_1_before_side', side);
  const before = g.breaking.broken();
  frames(4, () => g.breaking.broken() > before);
  const speedIn = drive.speed;
  frames(0.12);
  await take('town_2_moment');
  await take('town_2_moment_side', side);
  frames(0.35);
  await take('town_3_coming_down');
  await take('town_3_coming_down_side', side);
  frames(0.5);
  keys('');
  const speedOut = drive.speed;
  frames(2.5);
  await take('town_4_wreckage');
  await take('town_4_wreckage_side', side);
  await take('town_4_wreckage_above', [first.x + 7, 7, first.z + 5, first.x - 1, 0.3, mid]);
  if (pictures) {
    g.step(1 / 60);
    said.screen = 'for the marks in the corner: npm run play -- "?town" run=scripts/runs/breaking.js screen=break_town_5_page';
  }
  said['a shop on the main street, into its posts at a slant'] = { 'speed going in': round(speedIn), 'speed a second on': round(speedOut), broken: brokenNow(), 'marks of trouble': g.state().trouble.marks };
  return said;
}

// ---------------------------------------------------------------------------------------------------------------
// The yard.
const yard = g.proving;

// 1. A row of six barrels, driven into at a held pace and then with no pedal down, at three speeds. (The pictures are of the second.)
for (const [i, speed] of [6, 12, 18].entries()) {
  const row = yard.rows[i];
  const from = g.breaking.broken();
  const seen = speed === 12;
  const side = [row.x + 7.5, 1.7, row.from - 1, row.x, 0.8, row.from - 3];
  g.place(row.x, row.from + 6, 0);
  drive.speed = speed;
  if (seen) {
    await take('row_1_before');
    await take('row_1_before_side', side);
  }
  upTo(speed, () => g.breaking.broken() > from);
  if (seen) {
    frames(0.12);
    await take('row_2_moment');
    await take('row_2_moment_side', side);
    frames(0.3);
    await take('row_3_after');
    await take('row_3_after_side', side);
  }
  // On along the row: how fast it was going as the last one broke, and how long the row took.
  let broke = g.breaking.broken() - from;
  let after = drive.speed;
  let took = seen ? 0.42 + 2 / 60 : 0;
  let last = took;
  frames(2.5, () => drive.z < row.to - 6 || Math.abs(drive.speed) < 0.05, () => {
    took += 1 / 60;
    if (g.breaking.broken() - from > broke) {
      broke = g.breaking.broken() - from;
      after = drive.speed;
      last = took;
    }
  });
  const stopped = broke < 6;
  const z = drive.z;
  said[`1 a row of six barrels at ${speed} m/s`] = { broke, 'speed as the last of them broke': round(after, 2), 'seconds from the first to the last': round(last, 2), 'what that long with no pedal costs by itself (m/s)': round(coasting(speed, last), 2), 'and then': stopped ? `the ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][broke]} stopped it, ${round(z - (row.from - broke * 0.76), 2)} m short of its middle` : 'it went on' };
  if (seen) {
    frames(2);
    await take('row_4_wreckage', [row.x + 5, 4.2, row.from + 2, row.x, 0.1, row.from - 6]);
  }
}

// 2. Broken things do not stop the car a second time: the second row again, at a pace that would not break a barrel.
{
  const row = yard.rows[1];
  g.place(row.x, row.from + 4.2, 0);
  drive.speed = 3;
  let least = 99;
  frames(6, () => drive.z < row.to - 2, () => {
    // (Held to the pace: what is read is how fast it was still going after each frame.)
    least = Math.min(least, drive.speed);
    drive.speed = 3;
  });
  said['2 the same row again at 3 m/s'] = { 'went through': drive.z < row.to - 2, 'slowest it went (m/s)': round(least, 2) };
}

// 3. A barrel by itself: nudged at 1 m/s, pushed at 3 m/s, hit at 4 m/s.
{
  const { x, z } = yard.alone;
  const from = g.breaking.broken();
  const at = {};
  for (const speed of [1, 3, 4]) {
    g.place(x, z + 4.6, 0);
    let stood = 0;
    frames(6, () => g.breaking.broken() > from || stood > 30, () => {
      // (Held to the pace until the car is stopped by something.)
      if (drive.z > z + 1.7) drive.speed = speed;
      else stood++;
    });
    at[`${speed} m/s`] = g.breaking.broken() > from ? 'it broke' : `it stood, and the car stopped ${round(drive.z - z, 2)} m from its middle`;
  }
  said['3 a barrel by itself'] = at;
}

// 4. A stone lantern at 12 m/s, with no pedal down.
{
  const { x, z } = yard.lantern;
  const from = g.breaking.broken();
  g.place(x, z + 6, 0);
  // (Held at 12 m/s to within half a metre of where the car's own circle meets the lantern's.)
  upTo(12, () => drive.z < z + 2.2);
  const going = drive.speed;
  frames(0.1);
  const after = Math.hypot(drive.speed);
  frames(1);
  said['4 a stone lantern at 12 m/s'] = { 'things broken': g.breaking.broken() - from, 'speed going in': round(going), 'speed a tenth of a second after': round(after, 2), 'and a second after that': round(Math.hypot(drive.speed), 2), 'the car stands this far from its middle (m)': round(Math.hypot(drive.x - x, drive.z - z), 2) };
  await take('stone', [x + 5, 2, z + 5, x, 0.8, z + 1]);
}

// 5. A fence across the way, at 12 m/s.
{
  const { x0, x1, z } = yard.fence;
  const x = (x0 + x1) / 2 + 0.7;
  const from = g.breaking.broken();
  g.place(x, z + 7, 0);
  drive.speed = 12;
  const side = [x + 8, 2.4, z + 4, x, 0.6, z - 1];
  await take('fence_1_before_side', side);
  upTo(12, () => g.breaking.broken() > from);
  let after = drive.speed;
  let broke = g.breaking.broken();
  frames(0.15, null, () => {
    if (g.breaking.broken() > broke) [broke, after] = [g.breaking.broken(), drive.speed];
  });
  await take('fence_2_moment');
  await take('fence_2_moment_side', side);
  frames(3);
  await take('fence_3_wreckage_side', side);
  const stretches = g.breaking.things.filter((thing) => thing.parts[0].kind === 'fence' && Math.abs(thing.z - z) < 0.5);
  said['5 a fence at 12 m/s'] = { 'stretches there are': stretches.length, 'stretches driven out': stretches.filter((thing) => thing.broken).length, 'speed as the last of them broke': round(after, 2) };
}

// 6. A lean-to's posts: the shop that faces the car, one post and then the next.
{
  const posts = yard.shop.posts;
  const things = posts.map((post) => g.breaking.things.find((thing) => thing.parts[0].kind === 'post' && Math.hypot(thing.x - post.x, thing.z - post.z) < 0.1));
  const lean = things[0].of;
  const side = [posts[0].x - 8, 2.4, posts[0].z + 6, posts[0].x + 2.5, 1.2, posts[0].z - 1];
  const each = [];
  for (const [i, post] of posts.entries()) {
    if (lean.broken) break;
    g.place(post.x, post.z + 7, 0);
    drive.speed = 10;
    if (i === 0) await take('post_1_before_side', side);
    const after = upTo(10, () => things[i].broken);
    frames(0.15);
    if (i === 0) await take('post_2_first_post_side', side);
    else await take('post_3_second_post_side', side);
    frames(0.45);
    if (lean.broken) await take('post_4_coming_down_side', side);
    frames(2.5);
    each.push({ post: i + 1, 'posts standing': things.filter((thing) => !thing.broken).length, 'the lean-to': lean.broken ? 'came down' : 'stands', 'speed as the post broke': round(after, 2), 'and the car went on into the wall behind: tears in its paper, so far': g.state().torn });
  }
  await take('post_5_wreckage_side', side);
  said['6 a lean-to of three posts, a post at a time at 10 m/s'] = each;
}

// 7. One of each small thing, in a line: before, and after the car has been along it.
{
  const line = yard.line;
  const x = line[0].x;
  const views = [[x + 6.5, 3.4, 13, x, 0.3, 0], [x + 6.5, 3.4, -7, x, 0.3, -20], [x + 6.5, 3.4, -26, x, 0.3, -40], [x + 6.5, 3.4, -41, x, 0.3, -54]];
  for (const [i, view] of views.entries()) await take(`line_${i + 1}_standing`, view);
  const from = g.breaking.broken();
  g.place(x, line[0].z + 6, 0);
  drive.speed = 9;
  keys('KeyW');
  frames(14, () => drive.z < line[line.length - 1].z - 6, () => (drive.speed = Math.min(drive.speed, 10)));
  keys('');
  frames(3);
  for (const [i, view] of views.entries()) await take(`line_${i + 1}_wreckage`, view);
  said['7 one of each, in a line, at 9 to 10 m/s'] = { 'things in the line': line.length, broke: g.breaking.broken() - from, 'pieces lying': g.pieces.live() };
}

// 8. A tail swung along a shop's front: in toward it at 16 m/s, then Space with W and A. (After the line of things, which the car runs on into.)
{
  const stall = yard.stall;
  const mid = (stall.from + stall.to) / 2;
  const side = [stall.posts - 10, 2.4, mid + 5, stall.posts + 0.5, 1, mid];
  const turn = -10;
  const lead = 18;
  const from = g.breaking.broken();
  const here = (thing) => thing.x > stall.posts - 1 && thing.x < stall.wall + 8 && Math.abs(thing.z - mid) < 8;
  // (The slide is begun eighteen metres short of the stall, on a line that comes in toward its posts by ten degrees.)
  g.place(stall.posts - 0.5 + Math.sin((turn * Math.PI) / 180) * 6, stall.from + lead + Math.cos((turn * Math.PI) / 180) * 6, turn);
  drive.speed = 16;
  keys('KeyW');
  frames(3, () => drive.z < stall.from + lead);
  const into = drive.speed;
  keys('KeyW+KeyA+Space');
  frames(0.8);
  await take('swipe_1_coming');
  await take('swipe_1_coming_side', side);
  let slip = 0;
  let pace = 0;
  frames(3, () => g.breaking.broken() > from, () => {
    slip = deg(drive.slip);
    pace = Math.hypot(drive.speed, 0);
  });
  const heading = deg(drive.heading);
  frames(0.1);
  await take('swipe_2_moment');
  await take('swipe_2_moment_side', side);
  frames(0.3);
  await take('swipe_3_after');
  await take('swipe_3_after_side', side);
  frames(0.4);
  keys('');
  await take('swipe_4_coming_down_side', side);
  frames(3);
  await take('swipe_5_wreckage_side', side);
  await take('swipe_5_wreckage_above', [stall.posts - 5, 6, stall.from + 5, stall.posts + 0.5, 0.3, mid]);
  said['8 a tail swung along a shop front'] = { 'speed when the slide was begun': round(into), 'at the first break: slip (degrees)': round(slip, 0), 'the nose pointed (degrees left of north)': round(heading, 0), 'speed along its nose': round(pace), 'broken at the stall': brokenNow(here) };
}

// 9. A shed at 12 m/s, with firewood against one side of it and a ladder against the other.
{
  const shed = yard.shed;
  const from = g.breaking.broken();
  const side = [shed.x - 7, 2.6, shed.front + 7, shed.x, 1.2, shed.z];
  g.place(shed.x, shed.front + 8, 0);
  drive.speed = 12;
  await take('shed_1_before_side', side);
  const after = upTo(12, () => g.breaking.broken() > from);
  frames(0.2);
  await take('shed_2_moment');
  await take('shed_2_moment_side', side);
  frames(3);
  await take('shed_3_wreckage_side', side);
  said['9 a shed at 12 m/s'] = { broken: brokenNow((thing) => Math.hypot(thing.x - shed.x, thing.z - shed.z) < 4), 'speed as it broke': round(after, 2) };
}

// (What all of that came to, before anything is mended.)
const marks = () => round(g.state().trouble.marks, 2);
const rose = { 'marks after all of the above': marks(), 'worth, all told': g.state().trouble.total, 'the latest': g.state().trouble.latest.slice(0, 3).map((spot) => `${spot.what} (${spot.worth}) at ${spot.x}, ${spot.z}`) };

// 10. A paper screen: everything mended and that shop's lean-to taken down by hand, then into the paper of its front wall nose first at 8 m/s; the same place again; and 1.2 m along.
{
  g.breaking.mend();
  g.breaking.smash(g.breaking.things.find((thing) => thing.parts[0].kind === 'leanto' && thing.x > 30));
  frames(70, () => g.pieces.live() === 0);
  const paper = yard.shop.paper;
  const view = [paper.x - 2.5, 1.7, paper.z + 6.5, paper.x + 0.4, 1.2, paper.z];
  const each = [];
  await take('paper_1_before', view);
  for (const [i, x] of [paper.x - 0.8, paper.x - 0.8, paper.x + 0.4].entries()) {
    const torn = g.state().torn;
    g.place(x, paper.z + 8, 0);
    upTo(8, () => drive.z < paper.z + 2.6);
    frames(0.25);
    if (i === 0) await take('paper_2_moment_side', [paper.x - 6, 1.6, paper.z + 3.5, paper.x, 1.1, paper.z]);
    frames(1);
    each.push({ 'tears made': g.state().torn - torn, 'the car a second on (m/s)': round(Math.hypot(drive.speed), 2), 'its middle from the wall (m)': round(drive.z - paper.z, 2) });
  }
  g.place(paper.x - 6, paper.z + 12, 0);
  await take('paper_3_torn', view);
  said['10 a paper screen at 8 m/s: once, the same place again, and 1.2 m along'] = each;
}

// 11. The trouble: how much all that was, and how it cools with nothing new.
{
  // (From calm: the stall's lean-to brought down, and then nothing.)
  g.trouble.calm();
  g.breaking.mend();
  g.breaking.smash(g.breaking.things.find((thing) => thing.parts[0].kind === 'leanto' && thing.x < 30));
  g.place(0, 40, 0);
  const cooling = { 'a lean-to brought down': marks() };
  let gone = 0;
  for (const seconds of [5, 7, 10, 15, 20]) {
    frames(seconds - gone);
    gone = seconds;
    cooling[`after ${seconds} s`] = marks();
  }
  said['11 the trouble'] = { ...rose, cooling };
}

// 12. What a frame costs: before, in the middle of a break, and once the pieces are tidied away. (A yard is not a town: the town's own counts are from this file run without `&proving`.)
{
  g.breaking.mend();
  g.trouble.calm();
  const row = yard.rows[1];
  g.place(row.x, row.from + 9, 0);
  frames(0.3);
  const before = cost();
  drive.speed = 14;
  frames(2, () => g.breaking.broken() >= 4);
  const during = cost();
  frames(60, () => g.pieces.live() === 0);
  g.place(row.x, row.from + 9, 0);
  frames(0.3);
  said['12 a frame in the yard'] = { before, 'in the middle of a break': during, 'once tidied away': cost() };
}
return said;
