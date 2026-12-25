import { bales, broom, bucket, cask, casks, handcart, INDIGO, MADDER, parasol, PERSIMMON, rainBarrel, trough, tub, crates, ladder, within } from '../town/props';
import { cedarBall, hitchingRail, jar, longCloths, poles, reedScreen, sandals, sawhorse, tubStack } from './dressHousesKinds';
import { baskets, umbrellas } from './dressStreetThings';
import { barrels, crated, goodsOn, lamps, leaning, pines, roofed, seat, sign, WEIGHS, wood, type QuarterStories, type Stories, type Story, type Told } from './dressHousesFront';
import { diceAt } from './housesPlan';

/**
 * What the houses' people have put at the door, quarter by quarter. Each house is told as a small STORY and not strewn with
 * things: a brewer has his casks and a ball of cedar, a cooper his tubs, a tea house its benches. A quarter has its own
 * stories and its own share of houses that have none, for a rich front only counts beside a calm one. What hangs from the
 * eaves at every second or third house, always at the same place, is there for the driver: it goes by like the posts of a
 * railing, and by it he feels how fast he is.
 *
 * These are told wherever a district does not say otherwise (districts/). The number before a story is how often it is told,
 * against the others of its quarter.
 */

export const CALM: Story = (f) => {
  const t = f.roll();
  if (t < 0.2) {
    const x = f.find(0.4, 'wl');
    if (x !== null) f.stand(WEIGHS.broom, x, 0.1, 0.14, (b, at) => broom(b, at), 0, 0.2);
  } else if (t < 0.4) {
    const x = f.find(0.4, 'wl');
    if (x !== null) f.stand(WEIGHS.bucket, x, 0.36, 0.17, (b, at) => bucket(b, at, true));
  }
};
// Cloth, lanterns, signs, and goods in rows.
const MERCHANTS: Told[] = [
  [7, CALM],
  [1.6, (f) => (lamps(f, 1), pines(f))],
  [2.2, (f) => (goodsOn(f, 'cloth'), sign(f), lamps(f, 1))],
  [1.6, (f) => (goodsOn(f, 'fruit'), roofed(f, true), lamps(f, 1))],
  [1.4, (f) => {
    // A brewer.
    sign(f);
    f.hang(WEIGHS.ball, f.long / 2, f.over + 0.02, 0.06, (b, at) => cedarBall(b, at));
    const x = f.find(1.5, 'lw');
    if (x !== null) f.stand(WEIGHS.casks, x, 0.58, 0.62, (b, at) => casks(b, at));
    const y = f.find(0.7, 'lwo');
    if (y !== null) f.stand(WEIGHS.cask, y, 0.5, 0.36, (b, at) => cask(b, at));
  }],
  [1.4, (f) => {
    // A rice merchant.
    const x = f.find(1.8, 'lwo');
    if (x !== null) f.stand(WEIGHS.bale * 5, x, 0.58, 0.8, (b, at) => bales(b, at, 5));
    goodsOn(f, 'boxes', 1);
    sign(f);
  }],
  [1.2, (f) => (lamps(f, 4), barrels(f, 3))],
  [1.2, (f) => {
    // A potter's shop.
    goodsOn(f, 'pots');
    const x = f.find(2.1, 'lws');
    if (x !== null) for (let k = 0; k < 3; k++) f.stand(WEIGHS.jar, x + (k - 1) * 0.72, 0.5, 0.33, (b, at) => jar(b, at, [PERSIMMON, INDIGO, MADDER][k], k === 1 ? 1.1 : 0.92));
  }],
  [1, (f) => {
    // Umbrellas and fans.
    goodsOn(f, 'fans');
    const x = f.find(1.9, 'lws');
    if (x !== null && f.room >= 1.6) f.stand(WEIGHS.umbrella, x, 0.95, 0.75, (b, at) => umbrellas(b, at, [[0, 0, 0.3]]));
    sign(f);
  }],
  [1.2, (f) => (roofed(f, false), goodsOn(f, 'boxes'), crated(f), lamps(f, 1))],
];
// Wood, tubs and tools.
const CRAFTSMEN: Told[] = [
  [7, CALM],
  [1.6, (f) => {
    // A cooper.
    const x = f.find(2.4, 'wlo');
    if (x !== null) f.stand(WEIGHS.tubs * 5, x, 0.55, 0.85, (b, at) => tubStack(b, at, [3, 2]));
    barrels(f, 2);
  }],
  [1.6, (f) => {
    // A carpenter.
    const x = f.find(1.3, 'wl');
    if (x !== null) f.stand(WEIGHS.pole * 8, x, 0.05, 0.45, (b, at) => poles(b, at, 8, 2.35, false, diceAt(at.elements[12], at.elements[14], 3)), 0, 0.4);
    const y = f.find(2.3, 'wdls');
    if (y !== null) f.stand(WEIGHS.horse, y, 0.62, 0.6, (b, at) => sawhorse(b, at));
  }],
  [1.4, (f) => {
    // A maker of baskets.
    const x = f.find(1.2, 'wl');
    if (x !== null) f.stand(WEIGHS.bamboo * 9, x, 0.05, 0.45, (b, at) => poles(b, at, 9, 2.35, true, diceAt(at.elements[12], at.elements[14], 3)), 0, 0.4);
    const y = f.find(2, 'wls');
    if (y !== null) f.stand(WEIGHS.basket * 5, y, 0.5, 0.8, (b, at) => baskets(b, at, [3, 2]));
  }],
  [1.4, (f) => {
    // A dyer.
    const dyes = [INDIGO, INDIGO, 0x7f93ad, INDIGO];
    const x = f.find(2.6, 'wlso');
    if (x !== null) {
      f.weighs += WEIGHS.cloths;
      if (f.b) {
        const at = f.ground(x, f.over - 0.12);
        const up = f.eave - at.elements[13] - 0.06;
        f.b.things.one(() => longCloths(f.b!, within(at, 0, 0, 0, up), 2.5, 1.75, dyes), { at, radius: 0.5, slight: true });
      }
    }
    const y = f.find(1, 'wd');
    if (y !== null) f.stand(WEIGHS.tub, y, 0.58, 0.46, (b, at) => tub(b, at));
  }],
  [1.3, (f) => (wood(f), barrels(f, 1), leaning(f))],
  [1, (f) => {
    // An umbrella maker, whose work dries before the house.
    const x = f.find(2, 'wls');
    if (x !== null) f.stand(WEIGHS.umbrella, x, 0.62, 0.7, (b, at) => umbrellas(b, at, [[0, 0, -0.35]]));
    wood(f);
  }],
];
// Straw, carts, and seats for travellers.
const POST: Told[] = [
  [6, CALM],
  [2, (f) => {
    // A tea house.
    seat(f, true);
    seat(f, true);
    const x = f.where('d')[0];
    if (f.room > 2 && x !== undefined && f.take(f.mid(x) + 1.2, 0.5)) f.stand(WEIGHS.parasol, f.mid(x) + 1.2, 1.5, 0.25, (b, at) => parasol(b, at));
    lamps(f, 2);
  }],
  [1.6, (f) => {
    // Sandals and hats for the road.
    const x = Math.min(f.long - 1.6, f.long * 0.6);
    // (Not before a curtain, whose marks they would hide.)
    if (f.lot.cloth === undefined) f.hang(WEIGHS.sandals, x, f.over - 0.2, 0.12, (b, at) => sandals(b, at, 2.6));
    goodsOn(f, 'boxes', 1);
    seat(f, false);
  }],
  [1.6, (f) => {
    const x = f.find(2.5, 'wls');
    if (x !== null) f.stand(WEIGHS.reeds, x, 0, 0.55, (b, at) => reedScreen(b, at, 2.3, Math.min(2.5, f.eave - at.elements[13] - 0.1)), 0, 0.6);
    wood(f);
  }],
  [1.5, (f) => {
    // Straw and rice, and the cart they came on.
    const x = f.find(1.8, 'wls');
    if (x !== null) f.stand(WEIGHS.bale * 5, x, 0.58, 0.8, (b, at) => bales(b, at, 5));
    if (f.room > 2.2) {
      const y = f.find(3.1, 'wdls');
      if (y !== null) f.stand(WEIGHS.cart, y - 0.5, 1.05, 0.95, (b, at) => handcart(b, at, 'bales'), Math.PI / 2, 0.4);
    }
  }],
  [1.4, (f) => {
    // Where horses are changed.
    const x = f.find(2.1, 'wls');
    if (x !== null) {
      f.stand(WEIGHS.trough, x, 0.5, 0.62, (b, at) => trough(b, at));
      if (f.room > 1.7) f.stand(WEIGHS.rail, x, 1.2, 0.7, (b, at) => hitchingRail(b, at));
    }
    barrels(f, 1);
    lamps(f, 1);
  }],
  [1.4, (f) => (roofed(f, false), seat(f, false), barrels(f, 2), lamps(f, 1))],
  [1, (f) => (wood(f), leaning(f))],
];
// Paper lanterns by the door, and everything swept.
const INNS: Told[] = [
  [4, (f) => lamps(f, 2, 1.25)],
  [2, (f) => (lamps(f, 2, 1.25), pines(f))],
  [2, (f) => (lamps(f, 2, 1.25), seat(f, true))],
  [1, (f) => (lamps(f, 2, 1.25), sign(f), barrels(f, 1))],
];

/** The ground a storehouse's goods wait on. */
export const STORE: Story = (f) => {
  const t = f.roll();
  const x = f.long / 2 + (f.roll() < 0.5 ? -1 : 1) * f.long * 0.27;
  if (t < 0.3 && f.take(x, 1.8)) f.stand(WEIGHS.bale * 5, x, 0.6, 0.8, (b, at) => bales(b, at, 5));
  else if (t < 0.5 && f.take(x, 1.8)) f.stand(WEIGHS.crates, x, 0.6, 0.8, (b, at) => crates(b, at));
  else if (t < 0.6 && f.take(x, 0.7)) f.stand(WEIGHS.ladder, x, 0.12, 0.4, (b, at) => ladder(b, at, 3.2), 0, 0.4);
};
/** What stands along the side of a corner house, where there is a square or an avenue to look at it from. */
export const SIDE: Story = (f) => {
  // (One or two things and no more: a corner house has two or three walls to dress already.)
  const t = f.roll();
  const rain = f.long * 0.2;
  if (t < 0.35 && f.take(rain, 1)) f.stand(WEIGHS.rain, rain, 0.6, 0.42, (b, at) => rainBarrel(b, at));
  else if (t < 0.55) seat(f, f.lot.quarter !== 'craftsmen');
  else if (t < 0.7 && f.room > 2) {
    const x = f.find(3.1, 'wls');
    if (x !== null) f.stand(WEIGHS.crateCart, x - 0.5, 1.1, 0.95, (b, at) => handcart(b, at, 'crates'), Math.PI / 2, 0.4);
  } else barrels(f, 2);
  if (f.lot.quarter !== 'merchants' && f.roll() < 0.5) {
    if (t < 0.2) wood(f);
    else leaning(f);
  }
};
/** What leans on a craftsman's fence. */
export const FENCE: Story = (f) => {
  const x = f.long * (0.3 + 0.4 * f.roll());
  if (f.roll() < 0.6 && f.take(x, 1.2)) f.stand((f.lot.quarter === 'post' ? WEIGHS.bamboo : WEIGHS.pole) * 6, x, 0.1, 0.4, (b, at) => poles(b, at, 6, 2, f.lot.quarter === 'post', diceAt(at.elements[12], at.elements[14], 3)), 0, 0.4);
};

/** A quarter of a town: its houses' own stories, a storehouse here and there, a fence of boards, and the sides of its corner houses. */
export const townOf = (houses: Told[]): QuarterStories => ({ fronts: { shop: houses, plain: houses, store: [[1, STORE]], boards: [[1, FENCE]] }, side: SIDE });

/** What is told wherever a district has nothing of its own to say about a quarter. */
export const STORIES: Stories = { merchants: townOf(MERCHANTS), craftsmen: townOf(CRAFTSMEN), post: townOf(POST), inns: townOf(INNS), springs: townOf(INNS) };
