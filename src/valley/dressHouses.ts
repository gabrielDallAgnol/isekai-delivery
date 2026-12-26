import type { Screen } from '../town/breaking';
import type { TownBuilder } from '../town/builder';
import { INDIGO, MADDER, MOSS, within, type Circle } from '../town/props';
import { Front, pick, WEIGHS, type Stories, type Told } from './dressHousesFront';
import { dryingFloor } from './dressHousesKinds';
import { houseTimber, placeOf, storeTimber } from './dressHousesTimber';
import { disc, PALE, slight } from './dressStreetShapes';
import type { DressItem, MakeItems } from './dressing';
import { baysOn } from './housesAtlas';
import { diceAt, type Lot } from './housesPlan';
import { clothInset, endWalls, FOOT, frontWalls, hipped, openEnd, PENT, PENT_OUT, roofOf } from './housesShape';
import type { ValleyLand } from './valleyLand';

/**
 * The houses' own things, there only when the car is near: the timber that stands out from their walls
 * (dressHousesTimber.ts), and what their people have put at the door. What that is, is told as a story
 * (dressHousesStories.ts, or the district's own), with the helpers of dressHousesFront.ts. This file goes from house to
 * house and makes an item of each that has a story.
 */

/** What may be told of a house here, or nothing: then it is not dressed. */
function storiesOf(lot: Lot, stories: Stories): Told[] | undefined {
  const quarter = stories[lot.quarter];
  return (lot.kind === 'free' ? quarter?.free : quarter?.fronts)?.[lot.face];
}

/** How far the lowest eave of a house's front comes out. */
const eaveOut = (lot: Lot): number => (lot.floors > 1 ? PENT_OUT : lot.over);
/** What a house has before its front, told by its own dice. */
function frontOf(lot: Lot, land: ValleyLand, stories: Stories, dice: () => number, b: TownBuilder | null, solid: Circle[]): Front {
  const f = new Front(land, lot, frontWalls(lot)[0], lot.level + (lot.floors > 1 ? PENT : lot.eave), eaveOut(lot), b, solid);
  pick(storiesOf(lot, stories)!, dice)(f);
  return f;
}
/** Where something slight, a cane, can stand before a house: how far out it clears the eave, and whether the house has left that place free, `x` metres along its front from the left. */
export function caneAt(lot: Lot, land: ValleyLand, stories: Stories, x: number): { out: number; free: boolean } {
  const out = eaveOut(lot) + 0.14;
  if (!storiesOf(lot, stories)) return { out, free: true };
  const { stood } = frontOf(lot, land, stories, diceAt(lot.x[0], lot.z[0], 41), null, []);
  return { out, free: stood.every(([from, to, far]) => x < from - 0.12 || x > to + 0.12 || out > far + 0.12) };
}

/** The fronts whose picture has the posts and sills that dressHousesTimber.ts lays over it. */
const TIMBERED = new Set<Lot['face']>(['shop', 'plain', 'boards']);

/** Tell a house's stories: with a builder they are built, without one only weighed. */
function dress(lot: Lot, land: ValleyLand, stories: Stories, b: TownBuilder | null, solid: Circle[]): number {
  const dice = diceAt(lot.x[0], lot.z[0], 41);
  const f = frontOf(lot, land, stories, dice, b, solid);
  if (lot.kind !== 'row') return f.weighs;
  if (lot.face === 'store') return f.weighs + storeTimber(lot, b);
  if (!TIMBERED.has(lot.face)) return f.weighs;
  const { wall, eave } = f;
  let weighs = houseTimber(lot, b);
  // (Its cloth has the house's mark on it, in white.)
  if (lot.cloth !== undefined) {
    const inset = clothInset(lot);
    const strip = (lot.wide - 2 * inset) / 6;
    const [out, high] = [lot.floors > 1 ? 0.7 : 0.6, eave - 0.4];
    for (const k of [1, 2, 3, 4]) {
      f.weighs += WEIGHS.crest;
      if (b) slight(b, disc(Math.min(0.17, strip * 0.32), 12), PALE(b), within(placeOf(wall), inset + (k + 0.5) * strip, out + 0.012, 0, high));
    }
  }
  weighs += f.weighs;
  const side = stories[lot.quarter]!.side;
  for (const at of [0, 1] as const) {
    if (!side || !openEnd(lot, at)) continue;
    const end = endWalls(lot, at)[0];
    const s = new Front(land, lot, end, eave, 0.7, b, solid, true);
    side(s);
    weighs += s.weighs;
  }
  if (lot.cover !== 'thatch' && lot.deep > 8 && (lot.quarter === 'merchants' || lot.quarter === 'craftsmen') && !hipped(lot, 0) && !hipped(lot, 1) && dice() < 0.09) {
    weighs += WEIGHS.floor;
    const back = lot.deep * 0.24;
    const x = lot.wide * (0.35 + 0.3 * dice());
    if (b) dryingFloor(b, within(placeOf(wall), x, -back, 0, roofOf(lot).wall + lot.pitch * back), lot.pitch, [INDIGO, 0xe4d6b6, MADDER, MOSS].slice(0, 2 + Math.floor(dice() * 3)));
  }
  return weighs;
}

/** An item for every house of a district that has a story: the ones along its streets that a car can come close to. */
export const houseItems: MakeItems = function* ({ land, lots, stories }) {
  const items: DressItem[] = [];
  for (const lot of lots) {
    if (!storiesOf(lot, stories)) continue;
    yield;
    // (Nothing leans on many a fence, and many a wall has nothing before it.)
    if (lot.kind !== 'row' && !dress(lot, land, stories, null, [])) continue;
    let weighs: number | undefined;
    items.push({
      x: (lot.x[0] + lot.x[1]) / 2,
      z: (lot.z[0] + lot.z[1]) / 2,
      // (Added up only when somebody asks: a whole district's houses at once would hold up the picture.)
      get weighs() {
        return (weighs ??= dress(lot, land, stories, null, []));
      },
      build: (b, solid) => void dress(lot, land, stories, b, solid),
    });
  }
  return items;
};

/** Where the paper screens in a house's front are, for the nose of a car to tear: none, if none are drawn there. */
export function screenOf(lot: Lot): Screen | null {
  if (lot.kind !== 'row' || (lot.face !== 'shop' && lot.face !== 'plain')) return null;
  const [wall] = frontWalls(lot);
  const bays = baysOn(wall.face, wall.long, wall.toss);
  const each = wall.long / bays.length;
  const paper = [...bays].flatMap((letter, i) => (letter === 's' ? [{ x: (i + 0.5) * each - wall.long / 2, width: each - 0.2 }] : []));
  if (!paper.length) return null;
  const [dx, dz] = [wall.b[0] - wall.a[0], wall.b[1] - wall.a[1]];
  return { x: wall.a[0] + dx / 2, z: wall.a[1] + dz / 2, y: (wall.footA + wall.footB) / 2 + FOOT, angle: Math.atan2(-dz, dx), paper };
}
