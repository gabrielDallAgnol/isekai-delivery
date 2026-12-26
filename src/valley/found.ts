import type { LabDrive } from '../car/labDrive';
import { districtAt, HIDES, VIEWS, type DistrictName } from '../map/valley';
import { heardOf } from '../kept';
import type { ValleyLand } from './valleyLand';

/**
 * What there is to find in the valley: the lookouts, the places to be out of sight in, and the short cuts. All of them
 * are in the plan (map/valley.ts). They are found by driving there and by nothing else, and nobody is asked to: there is
 * a quiet word with the place's name, it is on the map from then on, and for a lookout or a secret a few coins lie there.
 *
 * It costs a glance at some twenty places five times a second.
 */
export type FindKind = 'lookout' | 'secret' | 'cut';
export interface Find {
  /** What it is called, which is also what it is kept by. */
  title: string;
  kind: FindKind;
  x: number;
  z: number;
  district: DistrictName;
}
/**
 * What lies there for whoever comes first, yen; and what the last one of a district pays on top. A place takes half a
 * minute to a minute and a half to drive to, and longer to find, and a delivery pays some ten thousand a minute: so the
 * nineteen places come to ¥67,000 and the six districts to ¥48,000, which is about three good deliveries. (They were a
 * third of that, and looking for one was a loss.)
 */
export const COINS: Record<FindKind, number> = { lookout: 2500, secret: 4000, cut: 0 };
export const ALL_FOUND = 8000;

/** One of the temples' own, which is no hiding place: the bend of the cherry climb with the five roofs and the white mountain in one look. */
const CHERRY_SEAT = { title: 'The cherry seat', x: 562, z: -1480 };
/** The plan's districts are drawn round points, and a few places by the edge of one are plainly the next one's. */
const RATHER: Record<string, DistrictName> = { 'In a boat house': 'cove', 'Maple Saddle': 'shrine', 'Through the bamboo': 'terraces' };

/**
 * What is said of a place nobody has found yet: a sentence somebody living there might say, and no mark on the map. Each
 * names what can be seen from the road that leads by.
 */
const WHISPERS: Record<string, string> = {
  'In the bamboo': 'Between the tea hills and the post town the bamboo closes over a narrow way.',
  'Under the five arches': 'The river runs low, and there is dry gravel under the five arches.',
  'In the open barn': 'One barn in the fields is open at both ends, and full of straw.',
  'Behind the water': 'A lantern burns at the foot of the long fall, and another where nobody can see it.',
  'In the sea cave': 'The two rocks wear a rope of straw. So does a dark bank not far from them.',
  'In the ice house': 'Beside the springs ring somebody has heaped earth and moss over last winter’s ice.',
  'In the cedars': 'The woodcutters keep a shed where the cedars stand closest.',
  'In a boat house': 'One of the boat houses has no boat, and no door either.',
  'In a harbour storehouse': 'One storehouse on Quay Street is empty, and never shut.',
  'In the castle garden': 'Four stone lanterns on Inner moat street lead to a gap in the trees.',
  'Under the canal bridge': 'Low over the canal hang lanterns, and one bridge hides them.',
  'In the lava caves': 'Behind the white mountain steam comes out of the old lava.',
  'The cherry seat': 'Halfway up the cherry climb is a bench, by a gap in the fence.',
};
const A_CUT = 'A pair of tall red and white cloths hangs where a way through begins.';

/** Where it is kept. */
const KEY = 'isekai-valley-found';
/** Within so many metres of a place one is there. It is less than from the road to any lookout: one has to pull in. */
const THERE = 9;
/** Nor on the bridge over it, or on the hill it is dug into. */
const LEVEL = 2.6;
/** A short cut has been driven when so much of it has been, without leaving it. */
const DRIVEN = 0.6;
/** Whoever has been put somewhere from further away than this has not driven there: he finds nothing within APART of it, until he has been further off. */
const PUT = 60;
const APART = 60;
const LOOKS = 0.2;

export interface Found {
  /** Everything there is, and whether it has been found. */
  readonly all: ReadonlyArray<Find>;
  has(title: string): boolean;
  /** How many of a district's have been found, of how many. */
  of(district: DistrictName): [number, number];
  /** Of what is left in a district, a word about the next: first what is hidden, then the lookouts, then the ways through. */
  whisper(district: DistrictName): string | null;
  update(dt: number): void;
}

function read(all: Find[]): Set<string> {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return new Set(Array.isArray(kept) ? all.map((f) => f.title).filter((title) => kept.includes(title)) : []);
  } catch {
    // (Nothing kept, or nothing that can be read.)
    return new Set();
  }
}

export function makeFound(land: ValleyLand, drive: LabDrive, tell: (find: Find, coins: number, all: boolean) => void): Found {
  const place = (kind: FindKind) => ({ title, x, z }: { title: string; x: number; z: number }): Find => ({ title, kind, x, z, district: RATHER[title] ?? districtAt(x, z).name });
  const cuts = land.roads.filter((road) => road.kind === 'cut');
  const all: Find[] = [
    ...VIEWS.map(place('lookout')),
    ...[...HIDES, CHERRY_SEAT].map(place('secret')),
    ...cuts.map((road) => place('cut')({ title: road.name, x: road.x[road.x.length >> 1], z: road.z[road.x.length >> 1] })),
  ];
  const height = new Map(all.map((find) => [find, land.height(find.x, find.z)]));
  const found = read(all);
  heardOf(KEY, () => read(all).forEach((title) => found.add(title)));

  const find = (what: Find) => {
    found.add(what.title);
    try {
      localStorage.setItem(KEY, JSON.stringify([...found]));
    } catch {
      // (A browser that keeps nothing: it lasts as long as the page.)
    }
    tell(what, COINS[what.kind], all.every((f) => f.district !== what.district || found.has(f.title)));
  };

  let since = 0;
  const was = { x: drive.x, z: drive.z };
  /** Where the car was put, while it is still near there. */
  let landed: { x: number; z: number } | null = null;
  /** The short cut it is on, and how much of it has been driven: from which of its points to which. */
  const on = { name: '', from: 0, to: 0 };
  return {
    all,
    has: (title) => found.has(title),
    of(district) {
      const theirs = all.filter((f) => f.district === district);
      return [theirs.filter((f) => found.has(f.title)).length, theirs.length];
    },
    whisper(district) {
      const left = (kind: FindKind) => all.find((f) => f.kind === kind && f.district === district && !found.has(f.title));
      const [secret, lookout] = [left('secret'), left('lookout')];
      if (secret) return WHISPERS[secret.title] ?? null;
      // (A lookout is told by what one sees from it.)
      if (lookout) return VIEWS.find((view) => view.title === lookout.title)!.says;
      return left('cut') ? A_CUT : null;
    },
    update(dt) {
      if ((since += dt) < LOOKS) return;
      since = 0;
      const { x, y, z } = drive;
      if (Math.hypot(x - was.x, z - was.z) > PUT) (landed = { x, z }), (on.name = '');
      was.x = x;
      was.z = z;
      if (landed && Math.hypot(x - landed.x, z - landed.z) > APART) landed = null;
      if (found.size === all.length) return;
      // (Only the short cuts are asked for: a street that crosses one on a bridge is nearer than its own middle line.)
      const at = land.roadAt(x, z, 20, (road) => road.kind === 'cut');
      if (at && at.far < at.road.width / 2 + 1.5 && Math.abs(at.y - y) < LEVEL) {
        if (on.name !== at.road.name) Object.assign(on, { name: at.road.name, from: at.i, to: at.i });
        on.from = Math.min(on.from, at.i);
        on.to = Math.max(on.to, at.i);
        if (!found.has(on.name) && on.to - on.from > (at.road.x.length - 1) * DRIVEN) return find(all.find((f) => f.title === on.name)!);
      } else if (!at) on.name = '';
      if (landed) return;
      for (const each of all) {
        if (each.kind === 'cut' || Math.abs(each.x - x) > THERE || Math.abs(each.z - z) > THERE || found.has(each.title)) continue;
        if (Math.hypot(each.x - x, each.z - z) < THERE && Math.abs(height.get(each)! - y) < LEVEL) return find(each);
      }
    },
  };
}
