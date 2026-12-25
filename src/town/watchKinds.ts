import type { Member } from './peopleSheet';

/**
 * The town's watch as the owner drew them (public/art/people/watchman.png and rider.png; their prompts are in
 * docs/people.md). They are kinds of figure like the townspeople and are drawn with them (figures.ts), but they are
 * nobody's until the watch itself puts one down: `people.figures.add('watchman')`.
 *
 * A watchman on foot: standing, running (two steps), blocking the way with his pole held level, leaping aside,
 * shaking a fist; from the front and from behind. A rider: standing, galloping (two steps), rearing; from the
 * front, from behind and from the side.
 */
export const WATCHMAN: Member = {
  name: 'watchman',
  // (His pole stands a little taller than he does.)
  tall: 1.82,
  work: 'talk',
  poses: ['stand', 'run', 'stride', 'block', 'leap', 'fist'],
  gait: ['run', 'stride'],
  cell: { wide: 1.9, tall: 2.3 },
};

export const RIDER: Member = {
  name: 'rider',
  // (Horse and rider are about 2.3 m to the top of his hat; the pole he holds upright is taller.)
  tall: 2.7,
  work: 'talk',
  poses: ['stand', 'gallop', 'stretch', 'rear'],
  gait: ['gallop', 'stretch'],
  views: 3,
  cell: { wide: 3.4, tall: 3.3 },
};

export const WATCH_KINDS: Member[] = [WATCHMAN, RIDER];
