import { laidOn, makeLoosePools, type Pool } from '../town/lights';
import { baysOn } from './housesAtlas';
import type { Lot } from './housesPlan';
import { frontWalls } from './housesShape';
import type { ValleyEye } from './part';
import type { ValleyLand } from './valleyLand';

/**
 * WHAT THE HOUSES THROW OUT INTO THE STREET when their lamps are lit: a warm fan before every paper screen, and a fainter one
 * before a shop whose shutters are still open. The windows themselves are lit in the houses' picture as far as one can see a
 * house, so this has to go as far too: when it came only with the things at the doors (dress.ts), a street was lit for forty
 * metres and dark from there on.
 *
 * It is worked out from the houses' plan alone, a square of ground at a time, when the lamps are lit and the eye comes near
 * it; and all of it is one thing to draw (town/lights.ts).
 */
const SQUARE = 48;
/** How far off it is seen, metres; on a computer further. (It fades over the outer part of that.) */
const SEEN = { light: 240, full: 400 };
const MOST = { light: 200, full: 460 };
/** How far the eye goes before it is asked again which squares are near. */
const MOVES = 10;
const HOUSES = 5;
/** How far a fan reaches out, metres, and how bright it is: before paper, and before an open shop or a lattice with a lamp behind it. */
const PAPER = { reach: 4.8, bright: 0.45 };
const SHOP = { reach: 3.6, bright: 0.3 };

export interface WindowLight {
  mesh: ReturnType<typeof makeLoosePools>['mesh'];
  update(dt: number, strength: number, eye: ValleyEye): void;
}

export function makeWindowLight(lots: readonly Lot[], land: ValleyLand, light: boolean): WindowLight {
  const seen = light ? SEEN.light : SEEN.full;
  const pools = makeLoosePools(light ? MOST.light : MOST.full, seen);
  pools.mesh.name = 'Light_windows';
  interface Square {
    x: number;
    z: number;
    lots: Lot[];
    pools: Pool[] | null;
    /** What is worked out of it so far, and of how many houses. */
    making: Pool[];
    done: number;
  }
  const squares = new Map<string, Square>();
  for (const lot of lots) {
    if (lot.kind !== 'row' || (lot.face !== 'shop' && lot.face !== 'plain')) continue;
    const [gx, gz] = [Math.floor(lot.x[0] / SQUARE), Math.floor(lot.z[0] / SQUARE)];
    const key = `${gx} ${gz}`;
    (squares.get(key) ?? squares.set(key, { x: (gx + 0.5) * SQUARE, z: (gz + 0.5) * SQUARE, lots: [], pools: null, making: [], done: 0 }).get(key)!).lots.push(lot);
  }
  const before = (lot: Lot): Pool[] => {
    const [wall] = frontWalls(lot);
    const bays = baysOn(wall.face, wall.long, wall.toss);
    const each = wall.long / bays.length;
    const [dx, dz] = [wall.b[0] - wall.a[0], wall.b[1] - wall.a[1]];
    const long = Math.hypot(dx, dz) || 1;
    const found: Pool[] = [];
    // (Bays of one kind side by side have one fan between them: laid one over the other they would add up.)
    for (let i = 0; i < bays.length; ) {
      const kind = bays[i] === 's' ? PAPER : wall.face === 'shop' && 'ol'.includes(bays[i]) ? SHOP : null;
      let to = i + 1;
      while (to < bays.length && bays[to] === bays[i]) to++;
      if (kind) {
        const along = ((i + to) / 2) * each;
        found.push(laidOn({ x: wall.a[0] + (dx / long) * along, z: wall.a[1] + (dz / long) * along, out: { x: -dz / long, z: dx / long }, half: ((to - i) * each) / 2 + 0.7, reach: kind.reach, bright: kind.bright, thing: null }, land.height));
      }
      i = to;
    }
    return found;
  };
  let near: Square[] = [];
  const at = { x: NaN, z: NaN };
  return {
    mesh: pools.mesh,
    update(dt, strength, eye) {
      if (strength > 0.002) {
        if (!(Math.hypot(eye.x - at.x, eye.z - at.z) < MOVES)) {
          // (Put somewhere else, or out of the garage into the night: it is all there at once. When it only gets dark, it comes square by square.)
          const jumped = Number.isNaN(at.x) ? strength > 0.5 : Math.hypot(eye.x - at.x, eye.z - at.z) > 60;
          Object.assign(at, { x: eye.x, z: eye.z });
          near = [...squares.values()].filter(({ x, z }) => Math.hypot(x - eye.x, z - eye.z) < seen + SQUARE);
          if (jumped) for (const square of near) square.pools ??= square.lots.flatMap(before);
          pools.set(near.flatMap((square) => square.pools ?? []));
        }
        // (A few houses in a frame, for each is a dozen questions to the land; and a square is lit when it is whole.)
        const next = near.find((square) => !square.pools);
        if (next) {
          next.making.push(...next.lots.slice(next.done, (next.done += HOUSES)).flatMap(before));
          if (next.done >= next.lots.length) (next.pools = next.making), pools.set(near.flatMap((square) => square.pools ?? []));
        }
      }
      pools.update(dt, strength, eye);
    },
  };
}
