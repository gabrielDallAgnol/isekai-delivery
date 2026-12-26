import type { DriveInput } from '../input';

/**
 * How the labs' car drives: a small model of a rear-driven car on a dirt road, made so that the car can be slid and
 * held in a slide. What it is, what it was measured to do and what it leaves out are in docs/town.md, "The drive".
 *
 * The car is one body on the ground with a speed along its nose, a speed sideways and a rate of turning. Its weight
 * stands on four tyres and moves between them as it speeds up, slows and corners. Each tyre pushes back against
 * whichever way it is slipping over the ground, up to a limit set by the weight on it, and what it spends on driving
 * or braking it cannot spend on holding the car's line. That one rule is where the lift-off slide, the handbrake turn
 * and the tail coming round under power all come from: none of them is written in.
 *
 * It is forgiving on purpose, for a phone and for keys whose steering is all or nothing. The front wheels are worked
 * for the player in a slide, the slide settles at an angle and does not grow into a spin, and letting go ends it: see
 * "What helps the player" among the numbers below, and the steering in `advance`. A real car does none of that.
 *
 * There are two handlings: street, an arcade racer's car, which is what a player gets, and the drift tuning, which is
 * the model as it was first made. What street changes is under "Street handling" below.
 *
 * It is still not the game's handling (docs/concept.md wants cargo, a bell and a physics body), and the numbers were
 * set by measuring, in scripts/runs/drift.js, and not yet by anyone's hands.
 */

/** Something the car cannot drive through: a circle on the ground. */
export interface Post {
  x: number;
  z: number;
  radius: number;
  /** It may give way: the car asks `gives` before it is stopped on it. */
  soft?: boolean;
}

/** Something the car cannot drive through: a box on the ground, turned by `angle` (radians, anticlockwise from above). */
export interface Block {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  angle: number;
  /** It may give way: the car asks `gives` before it is stopped on it. */
  soft?: boolean;
  /** Higher than the camera: it is kept out of this. */
  tall?: boolean;
}

export interface DriveLimits {
  /** The car is kept inside this box on the ground. */
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// ---- The car. Forces are per kilogram of car all through, so they read as metres a second, each second.
const G = 9.81;
const WHEELBASE = 2.55;
const HALF_BASE = WHEELBASE / 2;
const HALF_TRACK = 0.74;
/** How high the car's weight sits: what makes it shift between the tyres. */
const CENTRE_HEIGHT = 0.58;
/** How hard the car is to turn about its own middle (its radius of gyration, squared). */
const TURNING = 1.25;
/** The share of the sideways shift of weight that the front tyres take. */
const ROLL_FRONT = 0.58;
/** How quickly the weight moves between the tyres, a second. */
const SETTLES = 9;

const TOP_SPEED = 26;
const BACK_SPEED = 5;
/** The engine's push from rest, and how it backs the car up. */
const ENGINE = 5.6;
const REVERSE = 3.4;
/** In a slide the engine pushes this hard whatever the speed (as a share of its push from rest), which keeps the rear wheels spinning: a real one would run out of breath, and the slide would end with it. */
const SLIDE_PUSH = 1.4;
/** How quickly the engine answers the pedal going down, and coming up, a second. */
const ENGINE_PICKS_UP = 7;
const ENGINE_LETS_GO = 14;
/** Lifting off slows the car through its rear wheels: a little at any speed, more the faster it goes, and never more than the last. */
const COAST_STILL = 0.5;
const COAST_FAST = 0.15;
const COAST_MOST = 3.4;
/** The brake pedal's most, and the share of it at the front. */
const BRAKES = 11;
const BRAKES_FRONT = 0.5;
/** The handbrake asks the rear wheels for far more than they have, so they lock. */
const HANDBRAKE = 18;

// ---- The tyres.
/** How much of the weight on a tyre it can push with, at most: a dirt road. The rear has a little more, so the car left alone runs straight. */
const GRIP_FRONT = 1.0;
const GRIP_REAR = 1.06;
/** A tyre loaded harder grips a little worse for its weight. */
const LOAD_COST = 0.1;
/** The slip at which a tyre is giving about two thirds of its most: four degrees of angle, or the same of spin. */
const REF_ANGLE = (4 * Math.PI) / 180;
const REF = Math.tan(REF_ANGLE);
/** Below about this speed a tyre's slip is reckoned as if the car were moving this fast, so nothing shakes at rest. */
const SOFT = 1;
/** How far a driven wheel can spin up and a braked one slow down, in the same measure. The brake pedal never locks a wheel; the handbrake does. */
const SPIN_MOST = 7.5;
const BRAKE_MOST = 3;
/** The rear tyres' slip at which they begin to count as sliding (they are giving about four fifths of their most), and at which they are wholly so: what the dust goes by. */
const PAST_GRIP = 1.5;
const ALL_GONE = 5.5;

// ---- The steering.
/** Lock at a standstill, at speed, and the speed at which it is half way between; and the most the wheels can turn. */
const LOCK_SLOW = 0.56;
const LOCK_FAST = 0.1;
const LOCK_SPEED = 8;
const LOCK_MOST = 0.7;

// ---- What helps the player.
/** The help comes in as the tail swings out between these two angles. */
const HELP_FROM = (6 * Math.PI) / 180;
const HELP_FULL = (16 * Math.PI) / 180;
/** With the steering let go it comes in much sooner: the wheels follow the car as soon as the tail is out at all. */
const FREE_FROM = (1.5 * Math.PI) / 180;
const FREE_FULL = (5 * Math.PI) / 180;
/**
 * The slide the car settles to with the throttle or the handbrake held (the slide is wanted), how far the steering
 * moves that either way, and the slide it keeps with everything lifted but the steering still held into the turn.
 */
const HELD = (35 * Math.PI) / 180;
const SWING = (7 * Math.PI) / 180;
const LIFTED = (18 * Math.PI) / 180;
/** How hard the front wheels work to get there: how far inside the car's way they are turned, and how far outside, at most (in the tyres' own measure), and how much of that for each degree the slide is off by. */
const INSIDE_MOST = 4;
const OUTSIDE_MOST = 1.5;
const GAIN = 2;
/** It looks this many seconds ahead at where the slide is swinging to, so that it settles and does not rock. */
const STEADY = 0.45;
/** Past this much slide the front wheels are turned right out, to bring the tail back. */
const CATCH_FROM = (40 * Math.PI) / 180;
const CATCH_FULL = (58 * Math.PI) / 180;
const CATCH = 9;
/** And the car is turned back by a hand a real car does not have: this hard (radians a second, each second), and harder the faster the tail is still swinging out. */
const CATCH_TURN = 1;
const CATCH_STEADY = 10;
/** The handbrake is for a deeper slide than the throttle: everything above happens this much further out while it is held. */
const DEEPER = (14 * Math.PI) / 180;
/** The car cannot turn faster than this, radians a second. */
const YAW_MOST = 2.2;

// ---- Street handling: what is different when `easy` is set, which it is unless the player asks for the drift tuning.
/**
 * The owner asked on 25 December 2026 for the driving to be "more like a nfs game". So this is an arcade racer's car
 * and not a real one: far more grip than a dirt road has, all four wheels pulling, a steering wheel that asks for as
 * much bend as the tyres can give at that speed and no more, a slide that one pull of the handbrake starts and the
 * steering keeps, and nitro. It holds its line unless a slide is asked for: the power comes off as the tail steps out
 * and the wheels are turned to bring it back. The numbers were set in scripts/runs/street.mjs. (It is called `easy`
 * in the code because that is what it grew out of, and what is saved in players' browsers.)
 */
/** The help comes in between these two angles of tail-out when no slide has been asked for. */
const EASY_FROM = (6 * Math.PI) / 180;
const EASY_FULL = (13 * Math.PI) / 180;
/** A car cornering hard on grip hangs its tail out this far of itself, and is let: brought back to nought, it would not turn. */
const EASY_HANGS = (5 * Math.PI) / 180;
/** The power comes off between these two. */
const POWER_OFF_FROM = (6 * Math.PI) / 180;
const POWER_OFF_FULL = (13 * Math.PI) / 180;
/** The engine's push and the top speed, as shares of the drift tuning's: 39 m/s is 140 km/h, before any part is bolted on. */
const EASY_ENGINE = 1.6;
const EASY_TOP = 1.5;
/** The brake pedal's most as a share of the drift tuning's, and the front wheels' share of it. */
const EASY_BRAKES = 1.55;
const EASY_BRAKES_FRONT = 0.62;
/** The tyres' grip, as a share of the drift tuning's: holding the road, and in a slide. */
const EASY_GRIP = 2.1;
const EASY_GRIP_SLIDING = 1.3;
/** The front wheels' share of the engine, out of a slide; and how low the weight sits, so that all that grip does not lift a wheel. */
const EASY_FRONT_PULLS = 0.4;
const EASY_CENTRE = 0.36;
/** At speed, full lock is as much bend as the tyres can hold, and this much more angle for the tyres to work with. */
const EASY_LOCK_OVER = (8 * Math.PI) / 180;
/** And below about 60 km/h, where the tyres could hold far more, no more bend than turns the nose this fast (radians a second): any faster and one tap of a key puts the car across the road. */
const EASY_TURNS_MOST = 1.4;
/** Keys are all or nothing: the steering follows them this fast going on, and coming off (a second). */
const HAND_ON = 7.5;
const HAND_OFF = 12;
/** The handbrake locks the rear wheels only for this long (seconds) when the throttle is down: enough to swing the tail out. With the throttle up it is a handbrake for as long as it is held. */
const KICK = 0.3;
/**
 * A tap of the handbrake asks for a slide, however short, and the asking stands for this long (seconds): the steering
 * may go over before the tap, with it or just after it. The slide then starts by itself, the same for a short tap as
 * for a long one: the wheels lock for so long, and the nose is swung in this hard (radians a second, each second)
 * until the tail is this far out.
 */
const ASKS = 0.3;
const SWINGS_FOR = 0.24;
const SWINGS_IN = 5;
/** (How far ahead it looks at where the tail is swinging to, seconds.) */
const SWINGS_ON = 0.15;
const SWUNG = (22 * Math.PI) / 180;
/** The slide the kick goes for, and the one a car that has been right round is caught into: it is closed on this fast (a second). */
const EASY_HELD = (21 * Math.PI) / 180;
const CLOSES = 4;
/**
 * From there the tail is free. No angle is held: the steering pushes it further out or brings it in, and how far it has
 * got is the driver's doing. The front wheels follow the way the car is going, as they do in a driver's loose hands,
 * and are turned from there by this much of what the tyres can use (WHEELS); the hands push the tail this hard with the
 * throttle down, and by the second number of it with the throttle up (HANDS, HANDS_LIFTED; radians a second, each
 * second). The tyres pull it back in, the more the further out it is (PULLS_IN), and it loses its swing (SWING_FADES),
 * both a second.
 */
const WHEELS = 0.8;
const HANDS = 4.2;
const HANDS_LIFTED = 0.3;
const PULLS_IN = 1.4;
const SWING_FADES = 5;
/** And only very far out is there anything to lean on, so that the steering held right in does not spin it: past this it is pushed back this hard. (The handbrake held is the way right round.) */
const LEANS_FROM = (45 * Math.PI) / 180;
const LEANS_MOST = (62 * Math.PI) / 180;
const LEANS = 12;
/** With that taken away (`spins`) the tail is lost when it is this far out and the steering still held in: the car spins, until the steering is let go or turned the other way in time, or it has been round once. */
const LOST_FROM = (65 * Math.PI) / 180;
/**
 * The slide goes on until the driver has clearly done with it, and not at the first correction: the steering let go,
 * or the throttle lifted, each for this long (seconds). Or the car is slow. Held right over the other way for longer
 * than a correction (CROSSES) it does not end: the car swings through straight and slides to that side. Let go while it
 * is all but straight, on its way across, and it is over at once.
 */
const LETS_GO = 0.6;
const LIFTS = 0.45;
const SLIDES_ABOVE = 7;
const CROSSES = 0.35;
const ALL_BUT_STRAIGHT = (11 * Math.PI) / 180;
const LETS_GO_ACROSS = 0.07;
/** The tyres then take hold again over about this long (seconds), and not at once, which threw the car straight. Steered in again before they have, with the tail still this far out, it slides on. */
const TAKES_HOLD = 0.4;
const SLIDES_ON = (9 * Math.PI) / 180;
// Turning right round. A tap of the handbrake starts a slide; held, it goes on locking the rear wheels, as it would in a
// real car with the clutch down, and nothing steadies the tail any more: the car goes on turning, for as long as it is
// held, and what it is let go at is what the driver has to work with. Within reach, it is caught into a slide. Past
// that, the turn carries it on through backwards and round, or the steering brings it back the way it came.
/** Held this long (seconds) with the steering over, and above this speed, the tail is free. */
const FREE_AFTER = 0.36;
const FREE_ABOVE = 5;
/** How fast the car comes to turn while the handbrake is held (radians a second), how quickly it gets there (radians a second, each second), and how quickly it is caught or carried on when that is let go with the throttle down. */
const ROUND = 3.9;
const ROUND_COMES = 8;
const ROUND_CAUGHT = 12;
/** With the throttle up nothing is caught: the turning dies away by itself, this much of it a second. */
const ROUND_DIES = 0.9;
/** The tail can be caught when it is no further out than this; and it is an ordinary slide again when it is this far in. */
const CATCHES = (98 * Math.PI) / 180;
const CAUGHT = (42 * Math.PI) / 180;
/** All four tyres are sliding, on dirt: their grip then, as a share of the drift tuning's; and how much of what they scrub off is given back with the throttle down. */
const ROUND_GRIP = 1.45;
const ROUND_CARRY = 0.12;
/** A car that is running out of way stops turning too: it turns ever less between these speeds. */
const ROUND_FADES = [1.5, 9];
/** It is over when the car has all but stopped. */
const ROUND_ENDS = 2.5;
/**
 * Holding the road, the car stops turning when the hands do. By its tyres alone it went on for most of a second after
 * the steering was let go, and 25 degrees further, which feels like a floor with no friction. So what it turns beyond
 * what is asked is taken off it, this much of it a second. A little steering (ASKS_ALL of the way over) asks for all
 * the turning the tyres can give (TURNS_G, metres a second, each second), so a bend that is being steered is left alone.
 */
const STOPS_TURNING = 14;
const ASKS_ALL = 0.4;
const TURNS_G = 18;
/** In a slide the car is pushed on along the way it is going, up to this hard, so that it costs little speed: metres a second, each second. */
const CARRY = 11;
/** And its path is drawn round into the turn, this hard, the more the further out the tail is: a slide has to get the car round a bend that grip alone would not, or nobody would slide. */
const DRAWN = 9;
/**
 * What it costs: tyres going sideways bite, and a car that changes its way for nothing feels as if it were on ice. So
 * the slide takes this much off it, by how far out the tail is (metres a second, each second, if it were side on),
 * between these speeds. It is still the quicker way round a bend, and the slower way out of it.
 */
const SCRUBS = 1.5;
const SCRUBS_FROM = 7;
const SCRUBS_FULL = 15;
/** How much of what a part adds to the push reaches the road, and to the top speed: less of the one and more of the other, since here there is grip to spare and road to use it on. */
const PARTS_PUSH = 0.65;
const PARTS_TOP = 1.5;
/** With the wheel held far over the engine pushes no harder than this (metres a second, each second), whatever is bolted on, between these two shares of the lock and these two speeds: a stronger engine used to push the car wide. */
const BEND_PUSH = 3.2;
const BEND_FROM = 0.45;
const BEND_FULL = 0.9;
const BEND_SLOW = 9;
const BEND_FAST = 15;
/** Against a wall at speed the nose is turned along it, this fast at most (radians a second), so a glancing hit is a scrape and not a stop. */
const TURNS_ALONG = 3.2;

// ---- Nitro, in either handling.
/** A car's nitro: a full tank burns for this long, seconds; what it adds to the push (metres a second, each second); and what the top speed is multiplied by. */
export interface Nitrous {
  lasts: number;
  shove: number;
  reach: number;
}
/** What a car has when nobody says otherwise, as in the labs. In the game it is a part from the shop (garage/goods.ts), and a car without it has none. */
export const NITROUS: Readonly<Nitrous> = { lasts: 3, shove: 7, reach: 1.28 };
/** What fills it, a second: the tail out, going flat out, and only driving along. */
const NITRO_SLIDING = 0.24;
const NITRO_FAST = 0.05;
const NITRO_ALWAYS = 0.02;

// ---- The gears: there for the dial, the ear and the small catch in the push as each goes in.
/** The share of the top speed at which each gear gives way to the next. */
const GEARS = [0.17, 0.32, 0.48, 0.65, 0.83];
/** A change takes this long, seconds, and leaves this much of the push while it lasts. */
const CHANGE = 0.13;
const CHANGE_PUSH = 0.4;

// ---- For anyone, in either handling.
/** Past its top speed the engine holds the car back this hard for each metre a second over: a hill cannot run away with it. */
const OVER_TOP = 1.8;
/** After braking to a stop, the brake has to be held this long before it backs the car up. */
const BEFORE_BACKING = 0.45;
/** With no pedal down the car stands still below this speed, on a slope too. */
const STANDS = 0.5;
/** Pushed against something at less than this speed, the nose is turned along it this fast (radians a second), so the car comes away. */
const COMES_AWAY_UNDER = 3;
const COMES_AWAY = 1.3;

/** How much of a slope's pull the car feels. Less than all of it: a parked car creeps downhill and does not race. */
const SLOPE_PULL = 0.5;
/** How quickly a wheel follows a bump, a second. */
const SPRINGS = 16;
/** The car's own size on the ground, as a circle. */
const BODY = 1.25;
/** The longest step taken at once, seconds. */
const STEP = 1 / 120;

// ==== PARTS (docs/garage.md) =========================================================================================
/**
 * What the parts bolted onto the car, and the numbers in its ECU, change: each number multiplies one of the numbers
 * above, where it is used, and 1 leaves it as it is. `drive.tune` is STOCK unless the garage sets it, and with STOCK
 * the car drives exactly as it did. The places that read it are marked PARTS.
 */
export interface Tune {
  /** The grip of the front and of the rear tyres. */
  front: number;
  rear: number;
  /** How hard the engine pushes, the speed it runs out at, and how hard it holds the car back with the pedal up. */
  push: number;
  top: number;
  coast: number;
  /** How quickly the weight moves between the tyres. */
  settles: number;
  /** How deep a held slide is. */
  hold: number;
  /** How much of the steering the front wheels take, out of a slide, and how fast they follow the hands. */
  turnIn: number;
  quick: number;
  /** How hard the brakes are, the front wheels' share of them, and how hard the handbrake is. */
  brakes: number;
  balance: number;
  handbrake: number;
}
export const STOCK: Readonly<Tune> = { front: 1, rear: 1, push: 1, top: 1, coast: 1, settles: 1, hold: 1, turnIn: 1, quick: 1, brakes: 1, balance: 1, handbrake: 1 };
// =====================================================================================================================

const smooth = (x: number, from: number, to: number): number => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** A tyre with more than its share of the weight on it grips a little worse for it, and one with less a little better. */
const worse = (weight: number): number => 1 - LOAD_COST * (weight / (G / 4) - 1);
/** How much of its most a tyre gives at this much slip: straight up at first, then bending over, and never falling. */
const bite = (slip: number): number => (2 / Math.PI) * Math.atan((Math.PI / 2) * slip);

export class LabDrive {
  x = 0;
  z = 0;
  /** Which way the nose points: 0 is toward -z, growing to the left (turning anticlockwise seen from above). */
  heading = 0;
  /** Metres a second along the nose; negative when backing up. */
  speed = 0;
  /** The front wheels' angle, radians, positive to the left. In a slide it includes the counter-steer the car adds. */
  steer = 0;
  /** How hard it is turning and speeding up, for the body's lean: sideways and forward, in g. */
  lean = { side: 0, fore: 0 };
  /**
   * The angle between where the nose points and where the car is going, radians: positive when it is going to the
   * left of its nose, so `heading + slip` is the way it is going. Nothing below walking pace, and measured from the
   * tail when backing up; but while the car is turning right round (`round`) it is always from the nose, so it goes to
   * half a turn either way.
   */
  slip = 0;
  /** How far the rear tyres are past their grip, 0 to 1: for dust and sound. */
  sliding = 0;
  /** The height of the ground under the car, and how the ground tips it: nose up, and left side down, in radians. All 0 without `ground`. */
  y = 0;
  pitch = 0;
  roll = 0;
  /** The land's height at a place, if the land is not flat. Read under each wheel, every step. */
  ground: ((x: number, z: number) => number) | null = null;
  /**
   * Street handling: fast, and the car holds its line unless a slide is started with the handbrake. Clear it for the
   * drift tuning, in which firm steering with the throttle down is enough.
   */
  easy = true;
  /** A try-out, in street handling: nothing leans on the tail far out, so steering held in for too long spins the car. */
  spins = false;
  /** It has spun so, and has not yet been round past where it could be caught. */
  private lost = false;
  /** It was going backwards when the throttle went down with the steering straight: the nose stays where it points, and the car comes to go that way. */
  private facing = false;
  /** In street handling: whether a slide has been started and is not over yet. */
  drifting = false;
  /** And whether the tail is free, the handbrake having been held: the car may turn right round. */
  round = false;
  /** How fast it is going over the ground, whichever way it points, metres a second. */
  get going(): number {
    return Math.hypot(this.speed, this.aside);
  }
  /**
   * Which way a camera or a map should look to follow it, radians: most of the way toward where it is going, and all of
   * the way once it is turning right round, or the world would go round with it.
   */
  get follow(): number {
    return this.heading + this.slip * (0.8 + 0.2 * smooth(Math.abs(this.slip), 0.8, 1.4));
  }
  /** How far over the hands have the steering, -1 (left) to 1: the wheel, where `steer` is the road wheels. */
  get hands(): number {
    return this.hand;
  }
  /** The nitro on the car, or null for none; what is left in its tank, 0 to 1; and whether it is burning now. */
  nitrous: Readonly<Nitrous> | null = NITROUS;
  nitro = 0.6;
  burning = false;
  /** The gear it is in (0 is reverse), and how high the engine is turning, 0 to 1. */
  gear = 1;
  revs = 0;
  /** The most it will do on the engine alone, metres a second, with the parts it has: the end of the speed dial, and what "fast" is measured against. */
  get top(): number {
    return this.easy ? TOP_SPEED * EASY_TOP * this.tune.top ** PARTS_TOP : TOP_SPEED * this.tune.top;
  }

  /**
   * Small rises and dips laid over the land (a bank, a field's muddy bed), if there are any. Read under each wheel
   * every step like the land, but the car's springs take the edge off them.
   */
  bumps: ((x: number, z: number) => number) | null = null;
  /** What the ground takes off the car's speed, a second, for each metre a second it goes: standing water, standing rice. */
  drag = 0;
  /** How well the ground holds a tyre, against a dry dirt road (1): less on snow. */
  hold = 1;

  /** PARTS: what is bolted on. */
  tune: Tune = { ...STOCK };

  posts: Post[];
  limits: DriveLimits | null;
  /** Buildings and the like. */
  blocks: Block[] = [];
  /**
   * Asked when the car touches a post or a block that is marked `soft`, before it is stopped there: something that
   * may break (town/breaking.ts). It is told how fast the car is going into the thing and how fast it is going at
   * all, metres a second. If the thing gives way, the answer is the share of its speed the car is left with, and the
   * car goes on through; if it stands, the answer is less than 0, and the car is stopped on it like on anything else.
   */
  gives: ((thing: Post | Block, into: number, speed: number) => number) | null = null;

  /** Metres a second to the car's left, and its rate of turning (radians a second, anticlockwise). */
  private aside = 0;
  private turning = 0;
  /** How hard the engine is pulling, 0 to 1: it follows the pedal a little late. */
  private gas = 0;
  /** How far the tail was out a step ago, and how fast it is swinging out (radians a second). */
  private outBefore = 0;
  private swinging = 0;
  /** The steering as the hands have it, which follows the keys a little late in easy handling. */
  private hand = 0;
  /** How long the handbrake has been held this time, seconds. */
  private pulled = 0;
  /** A slide that goes on without the handbrake; how long the steering has been let go in it, held the other way, and the throttle lifted; and which way it turns (as the steering: 1 is right). */
  private latched = false;
  private loose = 0;
  private against = 0;
  private lifting = 0;
  private slideWay = 0;
  /** The slide is on its way from one side to the other. */
  private crossing = false;
  /** How much longer a tap of the handbrake goes on asking for a slide, and how much longer the tail is being swung out, seconds. */
  private asking = 0;
  private kicking = 0;
  /** How far the tyres have let go for a slide, 0 to 1: they take hold again a little at a time. */
  private letGo = 0;
  /** What is left of a gear change, seconds. */
  private changing = 0;
  /** Whether the car was braked to a stop and the brake not yet let go, and for how long it has stood so. */
  private brakedToRest = false;
  private stoodFor = 0;
  /** How long the throttle has been down with the car going nowhere, seconds: the page says how to back up. */
  pinned = 0;
  /** What the tyres are doing to the car, eased: it is what moves the weight about. */
  private pushed = { fore: 0, side: 0 };
  /** One tyre's answer, kept here so that a step makes nothing to be thrown away. */
  private along = 0;
  private across = 0;
  /** How high each wheel stands over the land, eased: front left, front right, rear left, rear right. */
  private lifted = [0, 0, 0, 0];
  /** The car's velocity over the ground, while it is being kept out of things. */
  private wx = 0;
  private wz = 0;

  constructor(posts: Post[] = [], limits: DriveLimits | null = null) {
    this.posts = posts;
    this.limits = limits;
  }

  place(x: number, z: number, heading: number): void {
    this.x = x;
    this.z = z;
    this.heading = heading;
    this.speed = this.aside = this.turning = this.gas = 0;
    this.outBefore = this.swinging = 0;
    this.steer = this.hand = 0;
    this.drifting = this.latched = this.burning = false;
    this.loose = this.against = this.lifting = this.changing = 0;
    this.asking = this.kicking = this.letGo = 0;
    this.round = false;
    this.gear = 1;
    this.revs = 0;
    this.pulled = this.stoodFor = this.pinned = 0;
    this.brakedToRest = false;
    this.slip = this.sliding = 0;
    this.lean.side = this.lean.fore = 0;
    this.pushed.side = this.pushed.fore = 0;
    this.stand(1);
  }

  step(input: DriveInput, dt: number): void {
    const steps = Math.max(1, Math.ceil(dt / STEP - 1e-6));
    for (let i = 0; i < steps; i++) this.advance(input, dt / steps);
  }

  /** Stand the car on the ground: its height, and how the ground tips it, from the height under each wheel. */
  private stand(ease: number): void {
    if (!this.ground && !this.bumps) {
      this.y = this.pitch = this.roll = 0;
      return;
    }
    const sin = Math.sin(this.heading);
    const cos = Math.cos(this.heading);
    // (Forward is (-sin, -cos) and left is (-cos, sin).)
    const fx = -sin * HALF_BASE;
    const fz = -cos * HALF_BASE;
    const lx = -cos * HALF_TRACK;
    const lz = sin * HALF_TRACK;
    const under = (wheel: number, x: number, z: number): number => {
      if (this.bumps) this.lifted[wheel] += (this.bumps(x, z) - this.lifted[wheel]) * ease;
      return (this.ground?.(x, z) ?? 0) + this.lifted[wheel];
    };
    const frontLeft = under(0, this.x + fx + lx, this.z + fz + lz);
    const frontRight = under(1, this.x + fx - lx, this.z + fz - lz);
    const rearLeft = under(2, this.x - fx + lx, this.z - fz + lz);
    const rearRight = under(3, this.x - fx - lx, this.z - fz - lz);
    this.y = (frontLeft + frontRight + rearLeft + rearRight) / 4;
    this.pitch = Math.atan2((frontLeft + frontRight - rearLeft - rearRight) / 2, WHEELBASE);
    const leftUp = Math.sin(Math.atan2((frontLeft + rearLeft - frontRight - rearRight) / 2, HALF_TRACK * 2));
    this.roll = -Math.asin(Math.max(-1, Math.min(1, leftUp / Math.max(0.3, Math.cos(this.pitch)))));
  }

  /**
   * One tyre. It is moving over the ground at (`rolls`, `slides`) in its own frame, with `weight` on it; the car asks
   * it to push along itself by `push` (the engine) and to hold back by `hold` (brakes). The answer is left in
   * `along` and `across`, and what is returned is how far it is slipping, in the tyres' own measure.
   *
   * The tyre has one budget. How far it slips sideways is given by how the car is moving; how far it must slip along
   * itself is whatever makes the push that was asked for, up to a wheel spinning or locked. The two slips together
   * say how hard it pushes and which way.
   */
  private tyre(rolls: number, slides: number, weight: number, grip: number, push: number, hold: number, locks: boolean): number {
    const most = grip * weight;
    if (most <= 1e-6) {
      this.along = this.across = 0;
      return 0;
    }
    const pace = Math.abs(rolls) + SOFT;
    const sideways = slides / (pace * REF);
    // The brakes work against the way the wheel is rolling, and fade to nothing as it stops: a stopped wheel has
    // nothing left to slow.
    const rolling = Math.abs(rolls) / pace;
    const asked = push - Math.sign(rolls) * hold;
    const braking = hold > Math.abs(push);
    const limit = braking ? Math.min(locks ? Infinity : BRAKE_MOST, rolling / REF) : SPIN_MOST;
    const want = Math.abs(asked) / most;
    let slip = limit;
    let total = Math.hypot(slip, sideways);
    if (total > 1e-9 && (bite(total) * slip) / total > want) {
      // Find the slip that gives what was asked: the push only grows with it.
      let low = 0;
      let high = limit;
      for (let i = 0; i < 14; i++) {
        slip = (low + high) / 2;
        total = Math.hypot(slip, sideways);
        if (total > 1e-9 && (bite(total) * slip) / total > want) high = slip;
        else low = slip;
      }
      total = Math.hypot(slip, sideways);
    }
    if (total <= 1e-9) {
      this.along = this.across = 0;
      return 0;
    }
    const each = (most * bite(total)) / total;
    this.along = Math.sign(asked) * each * slip;
    this.across = -each * sideways;
    return total;
  }

  /** Street handling: whether the car is in a slide that was asked for. It starts with a tap of the handbrake, and the steering and the throttle keep it: see ASKS and LETS_GO. */
  private slideOn(handbrake: number, hand: number, pedal: number, rolling: number, going: number, out: number, goes: number, dt: number): void {
    // (What the hands and the foot ask for, and not what the wheels and the engine have got to yet.)
    const over = Math.abs(hand) > 0.3;
    const fit = pedal > 0.3 && going > SLIDES_ABOVE && rolling > 0.5;
    if (handbrake > 0.2 && this.pulled <= dt * 1.5) this.asking = ASKS;
    else if (handbrake <= 0.2) this.asking = Math.max(0, this.asking - dt);
    if (this.asking > 0 && over && fit) {
      this.asking = 0;
      this.latched = true;
      this.kicking = SWINGS_FOR;
      this.slideWay = Math.sign(hand);
      this.crossing = false;
      this.loose = this.against = this.lifting = 0;
    } else if (!this.latched && this.letGo > 0.15 && over && fit && out > SLIDES_ON && goes === this.slideWay && hand * this.slideWay > 0) {
      this.latched = true;
      this.loose = this.against = this.lifting = 0;
    }
    this.kicking = Math.max(0, this.kicking - dt);
    if (this.latched) {
      this.loose = Math.abs(hand) < 0.2 ? this.loose + dt : 0;
      const across = goes !== this.slideWay || out < ALL_BUT_STRAIGHT;
      this.against = hand * this.slideWay < -0.7 ? this.against + dt : 0;
      // (Thrown over to the other side. A driver who thinks better of it before the car is across has the old side back at once.)
      if (this.kicking <= 0 && (this.against > CROSSES || (this.against > 0 && goes !== this.slideWay))) {
        this.slideWay = -this.slideWay;
        this.against = 0;
        this.crossing = true;
      }
      if (this.crossing && goes === this.slideWay && out > ALL_BUT_STRAIGHT) this.crossing = false;
      this.lifting = pedal < 0.2 ? this.lifting + dt : 0;
      if (this.loose > (this.crossing && across ? LETS_GO_ACROSS : LETS_GO) || this.lifting > LIFTS || rolling < 0.5 || going < SLIDES_ABOVE) this.latched = false;
    }
  }

  /**
   * Turning right round: whether the tail is free, and how fast the car is to turn, which the tyres alone would settle
   * for a real car and a driver with a wheel and three pedals. Here it is brought there at a rate a thumb can judge.
   * `over` is how far the way it is going is to the left of its nose, all the way round.
   */
  private turnRound(handbrake: number, hand: number, pedal: number, going: number, over: number, turning: number, dt: number): number {
    const held = handbrake > 0.2;
    if (!this.round) {
      this.lost = this.spins && !held && this.latched && this.kicking <= 0 && Math.abs(over) > LOST_FROM && hand * this.slideWay > 0.3 && going > FREE_ABOVE;
      if (!this.lost && (!held || this.pulled <= FREE_AFTER || Math.abs(hand) < 0.3 || going < FREE_ABOVE)) return turning;
      this.round = true;
    }
    const out = Math.abs(over);
    const to = Math.abs(hand) > 0.2 ? Math.sign(hand) : 0;
    if (out > CATCHES || hand * this.slideWay <= 0.3) this.lost = false;
    this.facing = !held && !to && pedal > 0.2 && (this.facing || out > CATCHES);
    let want = turning * Math.exp(-ROUND_DIES * dt);
    let comes = Infinity;
    if (held || this.lost) {
      if (to) [want, comes] = [-to * ROUND * Math.min(1, Math.abs(hand) * 1.2) * smooth(going, ROUND_FADES[0], ROUND_FADES[1]), ROUND_COMES * this.tune.handbrake /* PARTS */];
    } else if (pedal > 0.2) {
      comes = ROUND_CAUGHT;
      if (this.facing) want = 0;
      else if (out < CATCHES) want = Math.max(-ROUND, Math.min(ROUND, CLOSES * 1.3 * (over - to * EASY_HELD)));
      else want = (to ? -to : turning < 0 ? -1 : 1) * ROUND;
    }
    if (going < ROUND_ENDS || (!held && !this.lost && out < CAUGHT)) {
      this.round = this.lost = this.facing = false;
      this.kicking = this.loose = this.against = this.lifting = 0;
      this.crossing = false;
      this.latched = pedal > 0.2 && going > SLIDES_ABOVE;
      this.slideWay = to || Math.sign(over);
    }
    return turning + Math.max(-comes * dt, Math.min(comes * dt, want - turning));
  }

  /** The gears: which one it is in, and the moment's catch as it goes up. */
  private change(ahead: number, throttle: number, dt: number): void {
    this.changing = Math.max(0, this.changing - dt);
    const share = Math.max(0, ahead) / this.top;
    if (ahead < -0.3) this.gear = 0;
    else if (this.gear < 1) this.gear = 1;
    else if (this.gear <= GEARS.length && share > GEARS[this.gear - 1]) {
      this.gear++;
      if (throttle > 0.5) this.changing = CHANGE;
    } else if (this.gear > 1 && share < GEARS[this.gear - 2] * 0.86) this.gear--;
    const [from, to] = this.gear < 1 ? [0, 0.17] : [this.gear < 2 ? 0 : GEARS[this.gear - 2] * 0.55, GEARS[this.gear - 1] ?? 1];
    const turns = Math.min(1, Math.max(0, ((this.gear < 1 ? -ahead / this.top : share) - from) / (to - from)));
    // (Spinning its wheels in a slide it turns higher than the road says.)
    const wanted = Math.min(1, 0.12 + 0.88 * Math.max(turns, this.drifting ? 0.72 * throttle : 0, ahead < 1 ? 0.45 * throttle : 0));
    this.revs += (wanted - this.revs) * Math.min(1, dt * (wanted > this.revs ? 14 : 9));
  }

  /** What the garage has made of the car. A nitro that was not there before comes with its tank as full as any new car's. */
  fit(tune: Tune, nitrous: Readonly<Nitrous> | null): void {
    this.tune = { ...tune };
    if (nitrous && !this.nitrous) this.nitro = 0.6;
    if (!nitrous) this.nitro = 0;
    this.nitrous = nitrous;
  }

  /** The nitro tank: burnt down, or filled by the way the car is driven. */
  private fill(dt: number, out: number, going: number): void {
    if (!this.nitrous) this.nitro = 0;
    else if (this.burning) this.nitro = Math.max(0, this.nitro - dt / this.nitrous.lasts);
    else if (going > 6) this.nitro = Math.min(1, this.nitro + dt * (NITRO_ALWAYS + (out > 0.2 && this.sliding > 0.3 ? NITRO_SLIDING : 0) + (going > this.top * 0.8 ? NITRO_FAST : 0)));
  }

  private advance(input: DriveInput, dt: number): void {
    let ahead = this.speed;
    let aside = this.aside;
    let turning = this.turning;
    // (The engine takes a moment to answer the pedal, and less of one to let go: a tap of a key is not a kick.)
    const pedal = Math.min(1, Math.max(0, input.throttle));
    this.gas += (pedal - this.gas) * Math.min(1, dt * (pedal > this.gas ? ENGINE_PICKS_UP : ENGINE_LETS_GO));
    const throttle = this.gas < 1e-3 ? 0 : this.gas;
    const brake = Math.min(1, Math.max(0, input.brake));
    const handbrake = Math.min(1, Math.max(0, input.handbrake));
    const easy = this.easy;
    // (In street handling the steering follows a key a little late, so a tap is a nudge and not a lurch.)
    const wantHand = Math.min(1, Math.max(-1, input.steer));
    if (easy && input.keys) this.hand += (wantHand - this.hand) * Math.min(1, dt * (Math.abs(wantHand) > Math.abs(this.hand) ? HAND_ON : HAND_OFF));
    else this.hand = wantHand;
    this.pulled = handbrake > 0.2 ? this.pulled + dt : 0;
    const steerAsked = this.hand;

    // ---- The steering. Out of a slide the wheels go where they are told, with less lock the faster the car goes.
    const pace = Math.abs(ahead) + SOFT;
    const rearGoes = Math.atan2(aside - HALF_BASE * turning, pace);
    const frontGoes = Math.atan2(aside + HALF_BASE * turning, pace);
    const out = Math.abs(rearGoes);
    const holds = (EASY_GRIP * G * this.hold) / Math.max(1, ahead * ahead);
    const bend = Math.min(holds, EASY_TURNS_MOST / Math.max(1, Math.abs(ahead)));
    const lock = easy ? Math.min(LOCK_SLOW, Math.atan(WHEELBASE * bend) + EASY_LOCK_OVER * (bend / holds)) : LOCK_FAST + (LOCK_SLOW - LOCK_FAST) / (1 + (ahead / LOCK_SPEED) ** 2);
    const byHand = -steerAsked * this.tune.turnIn /* PARTS */ * lock;
    // In a slide they are turned toward where the car is going, as a driver's hands would turn them, and then a
    // little inside that or outside it, to bring the slide to the angle the player is asking for. He asks by holding
    // the steering either way with the throttle or the handbrake: into the turn for a deep slide, against it for a
    // shallow one. With the steering let go the wheels only follow the car, and the rear tyres pull it straight;
    // with everything let go they do it sooner. Far out, the wheels are turned right out, to catch it.
    // (None of this help below a running pace, or going backwards.)
    const rolling = smooth(Math.hypot(ahead, aside), 2.5, 6) * smooth(ahead, -1.5, 0.5);
    const held = Math.min(1, Math.abs(steerAsked));
    // Street handling: a slide is started with the handbrake and kept with the steering and the throttle.
    const way = rearGoes < 0 ? 1 : -1;
    const over = Math.atan2(aside, ahead);
    if (easy) turning = this.turnRound(handbrake, wantHand, pedal, Math.hypot(ahead, aside), over, turning, dt);
    const round = this.round;
    if (easy && !round) this.slideOn(handbrake, wantHand, pedal, rolling, Math.hypot(ahead, aside), out, -way, dt);
    this.letGo = round || this.latched || (easy && handbrake > 0.2) ? Math.min(1, this.letGo + dt * 15) : Math.max(0, this.letGo - dt / TAKES_HOLD);
    this.drifting = round || (easy && rolling > 0.5 && (handbrake > 0.2 || this.latched));
    const wanted = !easy || this.drifting;
    const helped = wanted
      ? rolling * smooth(out, FREE_FROM + (HELP_FROM - FREE_FROM) * held, FREE_FULL + (HELP_FULL - FREE_FULL) * held)
      : rolling * smooth(out, EASY_FROM, EASY_FULL);
    const into = -steerAsked * way;
    // (A little steering asks for nothing: a gentle bend is only a bend. And in street handling nothing is asked for
    // until a slide has been started.)
    const asked = wanted ? smooth(held, 0.25, 0.85) : 0;
    const powered = Math.max(this.gas, handbrake);
    // (In street handling the handbrake does not deepen the slide.)
    const deeper = easy ? 0 : handbrake * DEEPER;
    // (What the kick swings it to; and with no slide asked for, a hard bend may hang the tail out a little.)
    /** The tail is out and the hands have it: nothing holds it at an angle. */
    const free = this.latched && !round && this.kicking <= 0;
    const leansFrom = this.spins ? Math.PI : Math.min(LEANS_MOST, LEANS_FROM * this.tune.hold /* PARTS */);
    const deep = this.latched ? (-way === this.slideWay ? EASY_HELD : -EASY_HELD) : EASY_HANGS * Math.max(0, into);
    const settle = easy ? this.tune.hold /* PARTS */ * deep : this.tune.hold /* PARTS */ * asked * (powered * (HELD + SWING * into) + deeper + (1 - powered) * LIFTED * Math.max(0, Math.sign(into)));
    const caught = free ? smooth(out, leansFrom + 0.25, leansFrom + 0.6) : smooth(out - deeper, CATCH_FROM, CATCH_FULL);
    this.swinging += ((out - this.outBefore) / dt - this.swinging) * Math.min(1, dt * 25);
    this.outBefore = out;
    // (With no slide asked for, the wheels may be turned outside the car's way whichever way the steering is held:
    // the car is being brought back, not placed.)
    const outsideMost = wanted ? OUTSIDE_MOST * Math.max(0, -into) : OUTSIDE_MOST;
    const inside = free ? WHEELS * into - CATCH * caught : Math.min(INSIDE_MOST, Math.max(-outsideMost, (GAIN * (settle - out - STEADY * this.swinging)) / REF_ANGLE)) - CATCH * caught;
    const byHelp = frontGoes + way * inside * REF_ANGLE;
    // (Going round, the wheels point the way the car is going as far as they can, once the handbrake is let go.)
    const follows = round && handbrake <= 0.2 ? (Math.abs(over) < Math.PI / 2 ? over : -Math.sign(over) * (Math.PI - Math.abs(over))) : -steerAsked * LOCK_MOST;
    const turned = Math.min(LOCK_MOST, Math.max(-LOCK_MOST, round ? follows : byHand + (byHelp - byHand) * helped));
    // (A quicker rack is for the hands, and for as long as the tyres hold. In a slide the wheels follow the car, and following
    // it faster than the car was made for gave every tap of the key its whole force: the best steering box made the slides worse.)
    const quick = easy && this.tune.quick > 1 ? 1 + (this.tune.quick - 1) * (1 - this.letGo) : this.tune.quick;
    this.steer += (turned - this.steer) * Math.min(1, dt * ((easy ? 8.5 : 7) + 11 * helped) * quick /* PARTS */);

    // ---- What is asked of the wheels.
    let push = 0;
    /** How much of the rear wheels' push reaches the car: all of it, but for the extra spin of a slide. */
    let reaches = 1;
    // (In street handling, with the throttle down, the handbrake locks the wheels only to start the slide.)
    let hold = handbrake * HANDBRAKE * this.tune.handbrake /* PARTS */ * (easy && !round && throttle > 0.3 ? 1 - smooth(this.pulled, KICK * 0.7, KICK) : 1);
    if (this.kicking > 0) hold = Math.max(hold, HANDBRAKE * this.tune.handbrake /* PARTS */);
    let holdFront = 0;
    // Street handling with no slide asked for: the power comes off as the tail steps out.
    const forBend = wanted ? 0 : smooth(held, BEND_FROM, BEND_FULL) * smooth(ahead, BEND_SLOW, BEND_FAST);
    const power = wanted ? throttle : throttle * (1 - 0.92 * (1 - this.letGo) * rolling * smooth(out, POWER_OFF_FROM, POWER_OFF_FULL));
    const engine = easy ? ENGINE * EASY_ENGINE : ENGINE;
    // (Nitro burns while it is asked for, there is some, and the car is under power.)
    this.burning = !!input.nitro && !!this.nitrous && this.nitro > (this.burning ? 0 : 0.04) && throttle > 0.3 && ahead > 1;
    const top = this.top /* PARTS */ * (this.burning ? this.nitrous!.reach : 1);
    this.change(round ? Math.hypot(ahead, aside) : ahead, throttle, dt);
    const brakesFront = Math.min(0.95, (easy && !wanted ? EASY_BRAKES_FRONT : BRAKES_FRONT) * this.tune.balance) /* PARTS */;
    const brakes = BRAKES * (easy ? EASY_BRAKES : 1) * this.tune.brakes /* PARTS */;
    if (throttle > 0) {
      // (Going round, the clutch is down for as long as the handbrake is up.)
      if (round) push += handbrake > 0.2 ? 0 : throttle * engine;
      else if (ahead >= -0.2) {
        // In a slide that is being asked for, the wheels are spun as if the engine had its full push whatever the
        // speed, which is what lets the throttle hold the tail out; the car itself is pushed no harder than the
        // engine can push at this speed.
        const breath = 1 - (Math.max(0, ahead) / top) ** 3;
        const spun = Math.max(breath, SLIDE_PUSH * helped * (this.latched ? 1 : asked));
        push += power * engine * (easy ? this.tune.push ** PARTS_PUSH : this.tune.push) /* PARTS */ * spun * (easy && this.changing > 0 ? CHANGE_PUSH : 1);
        if (this.burning) push += power * this.nitrous!.shove * breath;
        if (forBend > 0) push = Math.min(push, push + (BEND_PUSH - push) * forBend);
        if (spun > breath) reaches = Math.max(0, breath) / spun;
      } else {
        // (Backing up, the throttle is the brake.)
        hold += throttle * brakes * (1 - brakesFront);
        holdFront += throttle * brakes * brakesFront;
      }
    }
    if (brake > 0) {
      if (ahead > 0.3 || round) {
        hold += brake * brakes * (1 - brakesFront);
        holdFront += brake * brakes * brakesFront;
        this.brakedToRest = true;
        this.stoodFor = 0;
      } else {
        // Braked to a stop with the brake still held: it stands a moment before it backs up, so that a stop is a stop.
        if (this.brakedToRest && (this.stoodFor += dt) > BEFORE_BACKING) this.brakedToRest = false;
        if (this.brakedToRest) {
          hold += BRAKES * 0.5;
          holdFront += BRAKES * 0.5;
        } else push -= brake * REVERSE * Math.min(1, Math.max(0, BACK_SPEED + ahead));
      }
    } else this.brakedToRest = false;
    // (With no pedal down the engine holds the car back.)
    // (The pedal as the engine has it: in street handling it is eased as the tail steps out.)
    const coast = (1 - Math.max(wanted ? throttle : power, brake)) * Math.min(COAST_MOST, COAST_STILL * Math.tanh(Math.abs(ahead) / 0.6) + COAST_FAST * Math.abs(ahead)) * this.tune.coast /* PARTS */ + Math.max(0, ahead - top) * OVER_TOP;
    // (Through the rear wheels, which is what lets a lift of the throttle start a slide; in street handling with no
    // slide asked for, through all four, which does not.)
    if (wanted) hold += coast;
    else {
      hold += coast * 0.4;
      holdFront += coast * 0.6;
    }

    // ---- The weight on each tyre: it goes back under power and forward under brakes, and to the outside of a turn.
    const high = easy ? EASY_CENTRE : CENTRE_HEIGHT;
    const back = (this.pushed.fore * high) / WHEELBASE;
    const right = (this.pushed.side * high) / (HALF_TRACK * 2);
    const front = Math.max(0, G / 2 - back);
    const rear = Math.max(0, G / 2 + back);
    const frontLeft = Math.max(0, front / 2 - right * ROLL_FRONT);
    const frontRight = Math.max(0, front / 2 + right * ROLL_FRONT);
    const rearLeft = Math.max(0, rear / 2 - right * (1 - ROLL_FRONT));
    const rearRight = Math.max(0, rear / 2 + right * (1 - ROLL_FRONT));

    // ---- Each tyre in turn. The front two are turned by the steering; the rear two drive.
    const cos = Math.cos(this.steer);
    const sin = Math.sin(this.steer);
    const grip = this.hold * (easy ? EASY_GRIP + (EASY_GRIP_SLIDING - EASY_GRIP) * this.letGo : 1) * (round ? ROUND_GRIP / EASY_GRIP_SLIDING : 1);
    // (In street handling all four pull, but in a slide, which is the rear two's; backing up is as it was.)
    const pushFront = easy && !wanted && push > 0 ? push * EASY_FRONT_PULLS : 0;
    push -= pushFront;
    let pushFore = 0;
    let pushSide = 0;
    let twist = 0;
    for (let side = -1; side <= 1; side += 2) {
      // (side is 1 for the left-hand wheels.)
      const rolls = ahead - turning * HALF_TRACK * side;
      const slides = aside + turning * HALF_BASE;
      const weight = side > 0 ? frontLeft : frontRight;
      this.tyre(rolls * cos + slides * sin, slides * cos - rolls * sin, weight, grip * GRIP_FRONT * this.tune.front /* PARTS */ * worse(weight), front > 0 ? (pushFront * weight) / front : 0, front > 0 ? (holdFront * weight) / front : 0, false);
      const fore = this.along * cos - this.across * sin;
      const across = this.along * sin + this.across * cos;
      pushFore += fore;
      pushSide += across;
      twist += HALF_BASE * across - HALF_TRACK * side * fore;
    }
    let slipping = 0;
    for (let side = -1; side <= 1; side += 2) {
      const weight = side > 0 ? rearLeft : rearRight;
      const share = rear > 0 ? weight / rear : 0;
      slipping += this.tyre(ahead - turning * HALF_TRACK * side, aside - turning * HALF_BASE, weight, grip * GRIP_REAR * this.tune.rear /* PARTS */ * worse(weight), push * share, hold * share, handbrake > 0 || this.kicking > 0) / 2;
      if (this.along > 0) this.along *= reaches;
      pushFore += this.along;
      pushSide += this.across;
      twist += -HALF_BASE * this.across - HALF_TRACK * side * this.along;
    }

    // ---- The car answers. A slope pulls it downhill, gently.
    const downFore = -G * Math.sin(this.pitch) * SLOPE_PULL;
    const downSide = G * Math.sin(this.roll) * Math.cos(this.pitch) * SLOPE_PULL;
    const was = ahead;
    ahead += (pushFore + downFore + turning * aside) * dt;
    aside += (pushSide + downSide - turning * was) * dt;
    // (Going round, how fast it turns has been settled already, but for a little of what the tyres say.)
    turning += (twist / TURNING) * dt * (round ? 0.12 : 1);
    if (free) {
      const hands = HANDS * into * (HANDS_LIFTED + (1 - HANDS_LIFTED) * throttle);
      const leans = LEANS * Math.max(0, out - leansFrom) * (1 + Math.max(0, this.swinging));
      turning += way * rolling * (hands - PULLS_IN * out - SWING_FADES * this.swinging - leans) * dt;
    }
    // (The nose swung in, to start a slide.)
    if (!round && this.kicking > 0 && (out + SWINGS_ON * Math.max(0, this.swinging) < SWUNG || -way !== this.slideWay)) turning -= this.slideWay * SWINGS_IN * dt;
    if (round) {
      const going = Math.hypot(ahead, aside);
      const scrubbed = Math.max(0, -(pushFore * ahead + pushSide * aside) / Math.max(going, 1));
      const kept = 1 + (scrubbed * ROUND_CARRY * throttle * dt) / Math.max(going, 1);
      ahead *= kept;
      aside *= kept;
    } else if (this.drifting && throttle > 0.3) {
      // Carried through the slide: what the tyres scrub off along the way it is going is given back, up to a point.
      const going = Math.hypot(ahead, aside);
      const scrubbed = -(pushFore * ahead + pushSide * aside) / Math.max(going, 1);
      const carry = Math.min(CARRY * throttle, Math.max(0, scrubbed + (going < top * 0.5 ? 0.5 : -1)) + (this.burning ? this.nitrous!.shove * 0.6 : 0));
      const fore = (carry * dt) / Math.max(going, 1);
      ahead += ahead * fore;
      aside += aside * fore;
      // (The speeds are the car's own, along it and across it: turning the car turns the way it is going with it, and the slide keeps its angle.)
      this.heading += (way * DRAWN * Math.min(1.15, Math.sin(Math.min(out, Math.PI / 2)) / 0.5) * smooth(going, 5, 10) * Math.max(0, 1 - this.loose / LETS_GO) * dt) / Math.max(going, 1);
    }
    if (easy && !round) {
      const going = Math.hypot(ahead, aside);
      const kept = Math.max(0, 1 - (SCRUBS * this.letGo * Math.sin(Math.min(out, Math.PI / 2)) ** 2 * smooth(going, SCRUBS_FROM, SCRUBS_FULL) * dt) / Math.max(going, 1));
      ahead *= kept;
      aside *= kept;
    }
    this.fill(dt, out, Math.hypot(ahead, aside));
    const slowed = Math.max(0, 1 - this.drag * dt);
    ahead *= slowed;
    aside *= slowed;
    if (!round) turning -= way * rolling * caught * (CATCH_TURN + CATCH_STEADY * Math.max(0, this.swinging)) * dt;
    // (Only what turns the nose further off its way: coming back in line, it is let.)
    if (easy && !round && turning * aside <= 0) {
      const asked = Math.min(1, Math.max(0, -this.hand * Math.sign(turning)) / ASKS_ALL) * (TURNS_G / Math.max(Math.hypot(ahead, aside), 6));
      const beyond = Math.max(0, Math.abs(turning) - asked);
      turning -= Math.sign(turning) * beyond * (1 - Math.exp(-STOPS_TURNING * (1 - this.letGo) * rolling * dt));
    }
    const most = round ? ROUND * 1.1 : easy ? Math.max(YAW_MOST, Math.abs(this.turning) - ROUND_CAUGHT * dt) : YAW_MOST;
    turning = Math.min(most, Math.max(-most, turning));
    // (Held on the handbrake at a standstill it stays put, slope or no slope.)
    if (handbrake > 0 && throttle === 0 && brake === 0 && Math.hypot(ahead, aside) < 0.12 && Math.abs(turning) < 0.1) ahead = aside = turning = 0;
    // With no pedal down at all it stands where it has stopped, and does not roll back down a hill.
    if (throttle === 0 && brake === 0 && handbrake === 0 && Math.hypot(ahead, aside) < STANDS && Math.abs(turning) < 0.3) ahead = aside = turning = 0;
    this.pinned = throttle > 0.5 && Math.hypot(ahead, aside) < 0.5 ? this.pinned + dt : 0;

    this.heading += turning * dt;
    const hs = Math.sin(this.heading);
    const hc = Math.cos(this.heading);
    this.wx = -hs * ahead - hc * aside;
    this.wz = -hc * ahead + hs * aside;
    this.x += this.wx * dt;
    this.z += this.wz * dt;
    this.turning = turning;
    this.keepOut(dt);
    // (Back to the car's own frame: what it ran into has taken some of its speed.)
    this.speed = -hs * this.wx - hc * this.wz;
    this.aside = -hc * this.wx + hs * this.wz;
    this.stand(1 - Math.exp(-dt * SPRINGS));

    // ---- What the picture and the camera are told.
    const going = Math.hypot(this.speed, this.aside);
    this.slip = Math.atan2(this.aside, this.round ? this.speed : Math.abs(this.speed)) * smooth(going, 1, 3);
    const ease = Math.min(1, dt * 6);
    this.sliding += (smooth(slipping, PAST_GRIP, ALL_GONE) - this.sliding) * Math.min(1, dt * 10);
    const weightEase = Math.min(1, dt * SETTLES * this.tune.settles /* PARTS */);
    this.pushed.fore += (pushFore - this.pushed.fore) * weightEase;
    this.pushed.side += (pushSide - this.pushed.side) * weightEase;
    // (A sliding car is shown leaning harder than one that grips.)
    this.lean.side += ((pushSide / G) * (1 + 0.5 * this.sliding) - this.lean.side) * ease;
    this.lean.fore += (pushFore / G - this.lean.fore) * ease;
  }

  /** The car has touched something that faces it along (nx, nz): it keeps none of its speed into it, and rubs along it. */
  private touch(nx: number, nz: number, dt: number, rub: number): void {
    const into = this.wx * nx + this.wz * nz;
    if (into < 0) {
      this.wx -= into * nx;
      this.wz -= into * nz;
    }
    const kept = Math.max(0, 1 - dt * rub);
    this.wx *= kept;
    this.wz *= kept;
    this.turning *= kept;
    // Pushed against it and going nowhere, the nose is turned along it, away from where it is pressing: holding the
    // throttle against a tree or a wall then brings the car off it, where it used to stay for good.
    const speed = Math.hypot(this.wx, this.wz);
    if (this.easy && speed >= COMES_AWAY_UNDER) {
      // Scraping along it at speed: the nose comes round to the way the car is being sent.
      const way = Math.atan2(-this.wx, -this.wz) + (this.speed < 0 ? Math.PI : 0);
      const off = Math.atan2(Math.sin(way - this.heading), Math.cos(way - this.heading));
      this.heading += Math.max(-TURNS_ALONG * dt, Math.min(TURNS_ALONG * dt, off));
    }
    if (this.gas > 0.3 && speed < COMES_AWAY_UNDER) {
      const noseX = -Math.sin(this.heading);
      const noseZ = -Math.cos(this.heading);
      const pressing = -(noseX * nx + noseZ * nz);
      if (pressing > 0.05) {
        // (The way along the thing that the nose is already leaning; dead square, the steering says which, or left.)
        let lean = noseX * -nz + noseZ * nx;
        if (Math.abs(lean) < 0.08) lean = this.hand !== 0 ? -this.hand : 1;
        const tx = -nz * Math.sign(lean);
        const tz = nx * Math.sign(lean);
        // (Turning the heading up turns the nose to its own left.)
        const toLeft = tx * -Math.cos(this.heading) + tz * Math.sin(this.heading);
        this.heading += Math.sign(toLeft) * COMES_AWAY * dt * (1 - speed / COMES_AWAY_UNDER);
      }
    }
  }

  /** Whether a soft thing the car has touched, which faces it along (nx, nz), gives way. If it does, the car has paid for it in speed. */
  private goesThrough(thing: Post | Block, nx: number, nz: number): boolean {
    const kept = this.gives ? this.gives(thing, -(this.wx * nx + this.wz * nz), Math.hypot(this.wx, this.wz)) : -1;
    if (kept < 0) return false;
    this.wx *= kept;
    this.wz *= kept;
    return true;
  }

  /** Something light was knocked out of the way by a corner of the car: it is left with this share of its speed. */
  knock(kept: number): void {
    this.speed *= kept;
    this.aside *= kept;
  }

  /** Keep the car out of the posts and the blocks, and inside its limits. */
  private keepOut(dt: number): void {
    for (const post of this.posts) {
      const dx = this.x - post.x;
      const dz = this.z - post.z;
      const gap = Math.hypot(dx, dz);
      const least = post.radius + BODY;
      if (gap < least && gap > 1e-4) {
        if (post.soft && this.goesThrough(post, dx / gap, dz / gap)) continue;
        this.x = post.x + (dx / gap) * least;
        this.z = post.z + (dz / gap) * least;
        this.touch(dx / gap, dz / gap, dt, 2.5);
      }
    }
    for (const block of this.blocks) {
      const dx = this.x - block.x;
      const dz = this.z - block.z;
      // (Only those near enough to matter.)
      if (dx * dx + dz * dz > (Math.hypot(block.halfW, block.halfD) + BODY) ** 2) continue;
      const cos = Math.cos(block.angle);
      const sin = Math.sin(block.angle);
      // The car's place in the block's own frame.
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      const nx = Math.max(-block.halfW, Math.min(block.halfW, lx));
      const nz = Math.max(-block.halfD, Math.min(block.halfD, lz));
      let ox = lx - nx;
      let oz = lz - nz;
      let gap = Math.hypot(ox, oz);
      if (gap >= BODY) continue;
      let push: number;
      if (gap < 1e-4) {
        // Inside it: out by the nearest side.
        const toX = block.halfW - Math.abs(lx);
        const toZ = block.halfD - Math.abs(lz);
        if (toX < toZ) {
          ox = Math.sign(lx) || 1;
          oz = 0;
          gap = -toX;
        } else {
          ox = 0;
          oz = Math.sign(lz) || 1;
          gap = -toZ;
        }
        push = BODY - gap;
      } else {
        ox /= gap;
        oz /= gap;
        push = BODY - gap;
      }
      if (block.soft && this.goesThrough(block, ox * cos + oz * sin, -ox * sin + oz * cos)) continue;
      const px = lx + ox * push;
      const pz = lz + oz * push;
      this.x = block.x + px * cos + pz * sin;
      this.z = block.z - px * sin + pz * cos;
      this.touch(ox * cos + oz * sin, -ox * sin + oz * cos, dt, 2.2);
    }
    if (this.limits) {
      const x = Math.min(this.limits.maxX, Math.max(this.limits.minX, this.x));
      const z = Math.min(this.limits.maxZ, Math.max(this.limits.minZ, this.z));
      if (x !== this.x) this.touch(Math.sign(x - this.x), 0, dt, 6);
      if (z !== this.z) this.touch(0, Math.sign(z - this.z), dt, 6);
      this.x = x;
      this.z = z;
    }
  }
}
