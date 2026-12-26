// node --experimental-strip-types src/valley/steady.check.mjs   Checks what steady.ts decides, with made-up frame
// times and no page: a phone that is fast, slow, just too slow, held back by something other than the picture's size,
// and one whose way through the valley goes from light to heavy and back. It ends with 1 if anything is not as it should be.
import { makeSteady } from './steady.ts';

/** `cost(ratio, seconds)`: how long a frame takes at that sharpness, milliseconds. `every`: the screen shows a frame only so often. */
const drive = (light, dpr, seconds, cost, every = 1000 / 60, more) => {
  let ratio = dpr;
  const steady = makeSteady({ getPixelRatio: () => ratio, setPixelRatio: (to) => (ratio = to) }, light, more);
  const changes = [];
  let t = 0;
  while (t < seconds * 1000) {
    const took = cost(ratio, t / 1000, steady.more);
    const between = every ? Math.ceil(took / every - 1e-6) * every : took;
    t += between;
    if (steady.frame(between)) changes.push([+(t / 1000).toFixed(1), +ratio.toFixed(2), ...(more ? [steady.more] : [])]);
  }
  return { ratio: +ratio.toFixed(2), changes, steady };
};
const wrong = [];
const check = (name, ok, got) => {
  console.log(`${ok ? 'right' : 'WRONG'}  ${name}: ends at ${got.ratio}, changes ${JSON.stringify(got.changes)}`);
  if (!ok) wrong.push(name);
};
/** So much that does not depend on the picture's size, and so much for each of its pixels. */
const phone = (fixed, fill) => (ratio) => fixed + fill * ratio * ratio;

let got = drive(true, 1.5, 120, phone(4, 5));
check('a fast phone is left alone', got.changes.length === 0 && got.ratio === 1.5, got);
got = drive(true, 1.5, 120, phone(8, 16), 0);
check('a slow phone gets a smaller picture, soon, and keeps it', got.ratio < 1.5 && got.ratio >= 0.8 && got.changes[0][0] < 6 && got.changes.length <= 4 && phone(8, 16)(got.ratio) < 37, got);
got = drive(true, 1.5, 120, phone(8, 16));
check('the same on a screen that shows 60 a second', got.ratio >= 0.8 && Math.ceil(phone(8, 16)(got.ratio) / 16.67) <= 2, got);
got = drive(true, 1.5, 60, phone(10, 80), 0);
check('a very slow phone stops at 0.8', got.ratio === 0.8, got);
got = drive(true, 1.5, 240, phone(60, 0.2), 0);
check('what is not the picture\'s fault gives the sharpness back, and is seldom tried again', got.ratio === 1.5 && got.changes.length <= 12, got);
let n = 0;
got = drive(true, 1.5, 120, () => (++n % 45 === 0 ? 180 : 18), 0);
check('single slow frames are ignored', got.changes.length === 0, got);
got = drive(true, 1.5, 10, (_, t) => (t < 3.5 ? 90 : 16), 0);
check('the first seconds are ignored', got.changes.length === 0, got);
got = drive(true, 1.5, 60, (_, t) => (t > 20 && t < 20.1 ? 9000 : 16), 0);
check('a stop of nine seconds is ignored', got.changes.length === 0, got);
got = drive(true, 1.5, 60, () => 700, 0);
check('a machine that draws one frame in most of a second is slow, and not stopped', got.changes.length > 0, got);
got = drive(true, 1.5, 180, (r, t) => (t < 40 ? phone(8, 16)(r) : phone(5, 4)(r)), 0);
check('out of the city it sharpens again', got.ratio === 1.5, got);
got = drive(true, 1.5, 600, (r) => (r > 1.3 ? 40 : 20), 0);
check('one step too many: it does not swing', got.changes.length <= 9, got);
got = drive(false, 2, 120, phone(5, 5));
check('a computer is kept near 60', phone(5, 5)(got.ratio) <= 21, got);
// A computer with things to give up (more.ts): so much for the valley itself, so much for each step of the extra things,
// and so much for the picture's dots.
const all = { now: 3, all: 3 };
const desk = (fixed, things, fill) => (ratio, _, more) => fixed + things * more + fill * ratio * ratio;
got = drive(false, 1, 300, desk(4, 1, 4), 1000 / 60, all);
check('a good computer keeps all there is', got.changes.length === 0 && got.steady.more === 3, got);
got = drive(false, 1, 900, desk(8, 6, 4), 1000 / 60, all);
check('a middling one gives up things, stays sharp, and tries each again once', got.ratio === 1 && got.steady.more < 3 && got.changes.length <= 5, got);
got = drive(false, 1, 900, desk(10, 8, 30), 0, all);
check('a weak one gives up the things first, then the picture', got.ratio < 1 && got.steady.more === 0 && got.changes.length <= 9 && got.changes[0][0] < 6, got);
got = drive(false, 2, 900, desk(6, 0.5, 12), 0, all);
check('one with too many dots gets fewer of them, and does not swing', got.ratio < 2 && desk(6, 0.5, 12)(got.ratio, 0, got.steady.more) < 22, got);
got = drive(false, 1, 470, () => 33.3, 0, all);
check('one whose screen shows only 30 a second gets everything back, and is not tried over and over', got.steady.more === 3 && got.ratio === 1 && got.changes.length <= 12, got);
got = drive(false, 1, 900, (r, t) => (t > 60 && t < 90 ? 40 : 12), 1000 / 60, all);
check('after half a minute in which something else kept it busy all comes back', got.steady.more === 3 && got.ratio === 1, got);
got = drive(false, 1, 1800, (r, t, m) => ((t / 60) % 2 < 1 ? desk(6, 6, 6)(r, t, m) : desk(4, 1, 6)(r, t, m)), 1000 / 60, all);
check('between heavy streets and open country it does not swing', got.changes.length <= 6, got);
got = drive(false, 1, 30, desk(6, 6, 4), 1000 / 60, { now: 1, all: 3 });
check('it begins with what it could do the last time', got.changes.length === 0 && got.steady.more === 1, got);
got = drive(true, 1, 60, phone(10, 60), 0);
check('a screen with one dot to a point has one or two steps', got.ratio === 0.8, got);
got.steady.on = false;
const back = got.steady.frame(16);
check('off keeps the sharpest', back && got.steady.ratio === 1, { ratio: got.steady.ratio, changes: [] });
process.exit(wrong.length ? 1 : 0);
