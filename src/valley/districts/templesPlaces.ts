import { CHERRY_VIEW, type Clearing } from './templesClearings';
import type { ValleyLand, ValleyRoad } from '../valleyLand';

/**
 * Where the things of the temple quarter stand that somebody else has to know of from the start, long before the car comes
 * near: the lamps, whose light is seen from across the city in the evening (landmarksTemples.ts), and the burners, whose
 * smoke is drawn by itself (templesSmoke.ts). The district itself (temples.ts) stands the same things by the same lists, so that
 * a lamp is where its light was. No three.js here and nothing slow.
 */

/** A place beside a road: where it is, the way the road runs there, and on which side of it (1 its right). */
export interface Beside {
  x: number;
  z: number;
  dx: number;
  dz: number;
  side: number;
}

/** The lanes that cross Temple Street, and what each is known by. */
export const LANES = ['Bell Lane', 'Incense Lane', 'Stone Lantern Lane', 'Drum Lane', 'Moss Lane'] as const;
export type Lane = (typeof LANES)[number];
/** Metres from one of a lane's things to the next, which stands on the other side. */
const BEAT = 18;
/** How far off the lane's middle their own middle is. Stone may not come nearer to it than 3.6 m, and the walls begin at 5.1. */
export const LANE_OFF = 4.35;
/** Where a lane has not become itself yet, or is it no more: metres from its two ends. */
const LANE_ENDS = 14;
/** Moss Lane begins between craftsmen, who have their own things at the door; and Bell Lane in another district, as far as Temple Street. */
const FIRST: Partial<Record<Lane, number>> = { 'Moss Lane': 122, 'Bell Lane': 142 };
/** The bells in that other district (samurai.ts), which stand on as if there were no border: the last of them is over the way from the first of these. */
export const bellsBefore = (land: ValleyLand): Beside[] => laneBeats(land, 'Bell Lane', 16, 142 - BEAT / 2, 1);

const roadOf = (land: ValleyLand, name: string): ValleyRoad => {
  const road = land.roads.find((each) => each.name === name);
  if (!road) throw new Error(`There is no road called "${name}".`);
  return road;
};

/** The places along a road, one every metre or so that `every` asks for: what is there, and how far along it is. */
function* walk(road: ValleyRoad, every: number, from: number, to: number): Generator<{ x: number; z: number; dx: number; dz: number; i: number; n: number }> {
  let [along, next, n] = [0, from, 0];
  for (let i = 0; i + 1 < road.x.length && next < to; i++) {
    const [ex, ez] = [road.x[i + 1] - road.x[i], road.z[i + 1] - road.z[i]];
    const long = Math.hypot(ex, ez);
    for (; long && next < along + long && next < to; next += every, n++) {
      const t = (next - along) / long;
      yield { x: road.x[i] + ex * t, z: road.z[i] + ez * t, dx: ex / long, dz: ez / long, i, n };
    }
    along += long;
  }
}
const longOf = (road: ValleyRoad): number => {
  let long = 0;
  for (let i = 1; i < road.x.length; i++) long += Math.hypot(road.x[i] - road.x[i - 1], road.z[i] - road.z[i - 1]);
  return long;
};

/** Where a lane's own things stand: every 18 m, now on the one side and now on the other, and none where another street comes in. (`first`: which side it begins on.) */
export function laneBeats(land: ValleyLand, lane: Lane, from = FIRST[lane] ?? LANE_ENDS, to = Infinity, first = -1): Beside[] {
  const road = roadOf(land, lane);
  const out: Beside[] = [];
  for (const { x, z, dx, dz, n } of walk(road, BEAT, from, Math.min(to, longOf(road) - LANE_ENDS))) {
    const side = n % 2 ? -first : first;
    const [px, pz] = [x - dz * side * LANE_OFF, z + dx * side * LANE_OFF];
    const other = land.roadAt(px, pz, 24, (each) => each !== road);
    if (other && other.far < other.road.width / 2 + 3.5) continue;
    out.push({ x: px, z: pz, dx, dz, side });
  }
  return out;
}

/** Where the lanes cross Temple Street: a tall lamp at each of the four corners. `lane`: whose colours it wears. */
export function laneMouths(land: ValleyLand): Array<Beside & { lane: Lane }> {
  const street = roadOf(land, 'Temple Street');
  const out: Array<Beside & { lane: Lane }> = [];
  for (const lane of LANES) {
    const road = roadOf(land, lane);
    let best = { far: Infinity, x: 0, z: 0, ux: 0, uz: 0, vx: 0, vz: 0 };
    for (const { x, z, dx, dz } of walk(road, 1, 0, Infinity)) {
      const at = land.roadAt(x, z, 24, (each) => each === street);
      if (at && at.far < best.far) best = { far: at.far, x, z, ux: at.dx, uz: at.dz, vx: dx, vz: dz };
    }
    const { x, z, ux, uz, vx, vz } = best;
    // (The corner of two edges that need not cross squarely: so far off the one road's middle and so far off the other's.)
    const cross = ux * vz - uz * vx;
    const [offStreet, offLane] = [street.width / 2 + 0.75, road.width / 2 + 0.55];
    for (const a of [1, -1])
      for (const c of [1, -1]) {
        const [along, out_] = [(c * offLane) / cross, (a * offStreet) / cross];
        out.push({ x: x + ux * along + vx * out_, z: z + uz * along + vz * out_, dx: ux, dz: uz, side: a, lane });
      }
  }
  return out;
}

/** The outside of the cherry climb, and wherever the hill falls away from it: a lamp every 14 m behind its rail, from the foot to the top and down again. */
const CLIMB = { from: 40, to: 604, every: 14, off: 2.75 };
export function climbLamps(land: ValleyLand): Beside[] {
  const road = roadOf(land, 'The cherry climb');
  const out: Beside[] = [];
  for (const { x, z, dx, dz } of walk(road, CLIMB.every, CLIMB.from, CLIMB.to)) {
    const off = road.width / 2;
    const height = (side: number) => land.height(x - dz * side * (off + 9), z + dx * side * (off + 9));
    // (Out over the valley: that is where a car goes that is too fast, and from where the light is seen.)
    const side = height(1) < height(-1) ? 1 : -1;
    const [px, pz] = [x - dz * side * (off + CLIMB.off), z + dx * side * (off + CLIMB.off)];
    // (They end at the bench, and the gap before it is left free.)
    if (CHERRY_VIEW.some(([cx, cz, radius]: Clearing) => Math.hypot(px - cx, pz - cz) < radius)) continue;
    out.push({ x: px, z: pz, dx, dz, side });
  }
  return out;
}

/** The festival: its stage, and the poles that the ropes of lanterns run out to. Between the two there is a way right round. */
export const FESTIVAL = { x: -275, z: -1475, turn: 0.57, poles: 12, out: 22 };

/** The great burner before the pagoda, in the world. (The pagoda's own place is in landmarksSites.ts.) */
export const PAGODA = { x: 236, z: -1522, turn: -0.4, burner: 24 };

/** Where smoke goes up: [x, z, how high over the ground it begins, how much of it there is]. */
export function smokes(land: ValleyLand): Array<[x: number, z: number, over: number, size: number]> {
  const [s, c] = [Math.sin(PAGODA.turn), Math.cos(PAGODA.turn)];
  return [...laneBeats(land, 'Incense Lane').map(({ x, z }): [number, number, number, number] => [x, z, 1.7, 1]), [PAGODA.x + s * PAGODA.burner, PAGODA.z + c * PAGODA.burner, 3.2, 1.9]];
}
